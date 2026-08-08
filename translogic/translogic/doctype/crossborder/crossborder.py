# Copyright (c) 2026, David Gitau and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import now_datetime, today


class Crossborder(Document):
	def after_insert(self):
		self.update_status_from_routes()

	def validate(self):
		self.update_status_from_routes()

	def update_status_from_routes(self):
		routes = self.get("route_stops") or []
		if not routes:
			self.status = "New"
			self.current_action = ""
			return

		completed = [r for r in routes if r.status == "Completed"]
		if len(completed) == len(routes):
			self.status = "Offloaded"
			self.current_action = ""
			return

		self.status = "In Transit"
		next_stop = self._get_next_stop()
		if next_stop:
			action = _("{0} at {1}").format(next_stop.type, next_stop.location)
			self.current_action = action
		else:
			self.current_action = ""

	def _get_next_stop(self):
		for stop in self.get("route_stops") or []:
			if stop.status in ("Pending", "In Progress"):
				return stop
		return None

	def get_current_route(self):
		for stop in self.get("route_stops") or []:
			if stop.status == "In Progress":
				return stop
		return None

	def get_next_route(self):
		for stop in self.get("route_stops") or []:
			if stop.status == "Pending":
				return stop
		return None

	def has_items(self):
		return bool(self.get("items"))

	def all_items_processed(self, route):
		processed = [i.status in ("Loading", "In Transit", "Offloaded") for i in (self.items or [])]
		return all(processed)

	@frappe.whitelist()
	def start_route_action(self, route_rowname=None):
		routes = self.get("route_stops") or []
		if not routes:
			frappe.throw(_("No route stops defined. Add at least one loading/offloading location."))

		route = None
		if route_rowname:
			route = next((r for r in routes if r.name == route_rowname), None)
			if not route:
				frappe.throw(_("Route stop not found."))
		else:
			if self.get_current_route():
				frappe.throw(
					_("There is already a route stop In Progress. Complete it before starting the next one.")
				)
			route = self.get_next_route()
			if not route:
				frappe.throw(_("No pending route stops to start."))

		route.status = "In Progress"
		route.start_time = now_datetime().strftime("%H:%M:%S")
		if not route.actual_date:
			route.actual_date = today()

		if route.type == "Loading" and not self.loading_point:
			self.loading_point = route.location
		if route.type == "Offloading":
			self.destination = route.location

		self.update_status_from_routes()
		self.save(ignore_permissions=True)
		frappe.msgprint(_("Started: {0} at {1}").format(route.type, route.location))

	@frappe.whitelist()
	def scan_item(self, code):
		if not code:
			frappe.throw(_("No code was scanned."))

		item_name = self._parse_scanned_code(code)
		route = self.get_current_route()
		if not route:
			frappe.throw(_("No route stop is In Progress. Start a route action first (Loading/Offloading)."))

		if not frappe.db.exists("Crossborder Item", item_name):
			frappe.throw(_("Crossborder Item {0} does not exist.").format(item_name))

		match = next((d for d in (self.get("items") or []) if d.item == item_name), None)

		if route.type == "Loading":
			if not match:
				self.append("items", {"item": item_name})
		elif route.type == "Offloading":
			if not match:
				frappe.throw(_("Item {0} is not part of this Crossborder.").format(item_name))

		item_doc = frappe.get_doc("Crossborder Item", item_name)

		if route.type == "Loading":
			if item_doc.status == "In Transit":
				frappe.throw(_("Item {0} has already been loaded.").format(item_name))

			if item_doc.received_at and item_doc.received_at != route.location:
				frappe.throw(
					_("Item {0} was received at {1}, not {2}. It cannot be loaded at {2}.").format(
						item_doc.item_name or item_name, item_doc.received_at, route.location
					)
				)

			item_doc.status = "In Transit"
			frappe.db.set_value("Crossborder Item", item_doc.name, "status", "In Transit")
		elif route.type == "Offloading":
			if item_doc.status == "Offloaded":
				frappe.throw(_("Item {0} has already been offloaded.").format(item_name))

			if item_doc.destination and item_doc.destination != route.location:
				frappe.throw(
					_("Item {0} is destined for {1}, not {2}. It cannot be offloaded at {2}.").format(
						item_doc.item_name or item_name, item_doc.destination, route.location
					)
				)

			item_doc.status = "Offloaded"
			frappe.db.set_value("Crossborder Item", item_doc.name, "status", "Offloaded")

		self.save(ignore_permissions=True)

		frappe.msgprint(
			_("{0}: {1} ({2})").format(route.type, item_doc.item_name or item_name, route.location)
		)

	@frappe.whitelist()
	def end_route_action(self, route_rowname=None):
		route = None
		routes = self.get("route_stops") or []
		if route_rowname:
			route = next((r for r in routes if r.name == route_rowname), None)
			if not route:
				frappe.throw(_("Route stop not found."))
		else:
			route = self.get_current_route()
			if not route:
				frappe.throw(_("No route stop is In Progress to complete."))

		route.status = "Completed"
		route.end_time = now_datetime().strftime("%H:%M:%S")
		if not route.actual_date:
			route.actual_date = today()

		if route.type == "Loading" and not self.loaded_at:
			self.loaded_at = today()
		if route.type == "Offloading" and not self.offloaded_at:
			self.offloaded_at = today()

		self._warn_missing_items(route)

		processed_items = [d.item for d in (self.get("items") or []) if d.item]
		if processed_items:
			self._notify_route_completion(route, processed_items)

		self.update_status_from_routes()
		self.save(ignore_permissions=True)
		frappe.msgprint(_("Completed: {0} at {1}").format(route.type, route.location))

	@frappe.whitelist()
	def get_route_state(self):
		current = self.get_current_route()
		next_route = self.get_next_route()

		actions = []
		if current:
			actions.append(
				{
					"label": _("Complete {0} at {1}").format(current.type, current.location),
					"action": "end",
					"route": current.name,
				}
			)
		else:
			if next_route:
				actions.append(
					{
						"label": _("Start {0} at {1}").format(next_route.type, next_route.location),
						"action": "start",
						"route": next_route.name,
					}
				)

		return {
			"status": self.status,
			"current_action": self.current_action,
			"current_route": current.as_dict() if current else None,
			"next_route": next_route.as_dict() if next_route else None,
			"actions": actions,
			"can_scan": bool(current),
		}

	def _parse_scanned_code(self, code):
		code = (code or "").strip()
		if not code:
			frappe.throw(_("Empty scan input."))

		if "://" in code or code.startswith("/"):
			segments = [s for s in code.rstrip("/").split("/") if s]
			if not segments:
				frappe.throw(_("Could not determine item from URL: {0}").format(code))
			return segments[-1]
		return code

	def _notify_route_completion(self, route, item_names):
		item_docs = {}
		for name in item_names:
			try:
				item_docs[name] = frappe.get_doc("Crossborder Item", name)
			except frappe.DoesNotExistError:
				continue

		by_customer = {}
		for item_name, doc in item_docs.items():
			cust = doc.customer or "General"
			by_customer.setdefault(cust, []).append(doc)

		template_setting_field = (
			"goods_in_transit_whatsapp_template"
			if route.type == "Loading"
			else "goods_arrived_whatsapp_template"
		)
		template_name = frappe.db.get_single_value("TransLogic Settings", template_setting_field)

		whatsapp_account = frappe.db.get_single_value("TransLogic Settings", "notification_whatsapp_account")
		if not whatsapp_account:
			whatsapp_account = frappe.db.get_value("WhatsApp Account", {"is_default": 1}, "name")

		tracking_url = frappe.db.get_single_value("TransLogic Settings", "tracking_url") or ""

		for customer, docs in by_customer.items():
			for doc in docs:
				receiver_no = (
					getattr(doc, "mobile_no", None)
					or getattr(doc, "phone", None)
					or getattr(doc, "contact_no", None)
				)
				if not receiver_no and doc.customer:
					receiver_no = frappe.db.get_value(
						"Customer", doc.customer, "mobile_no"
					) or frappe.db.get_value("Customer", doc.customer, "phone")

				if receiver_no and template_name:
					if route.type == "Loading":
						body_values = [
							doc.customer_name or doc.customer or "Customer",
							doc.name,
							tracking_url,
						]
					else:
						body_values = [
							doc.customer_name or doc.customer or "Customer",
							doc.name,
							route.location,
						]

					message_payload = {
						"template_name": template_name,
						"body_values": body_values,
						"header": {},
						"buttons": [],
					}

					frappe.get_doc(
						{
							"doctype": "WhatsApp Message",
							"whatsapp_account": whatsapp_account,
							"to": receiver_no,
							"receiver_number": receiver_no,
							"template": template_name,
							"template_name": template_name,
							"message_type": "Template",
							"type": "Outgoing",
							"message": frappe.as_json(message_payload),
							"reference_doctype": "Crossborder Item",
							"reference_name": doc.name,
						}
					).insert(ignore_permissions=True)

	def _warn_missing_items(self, route):
		missing = []

		for d in self.get("items") or []:
			try:
				item_doc = frappe.get_doc("Crossborder Item", d.item)
			except frappe.DoesNotExistError:
				continue

			if route.type == "Loading":
				expected = item_doc.received_at == route.location
				processed = item_doc.status == "In Transit"
				if expected and not processed:
					missing.append(item_doc.item_name or item_doc.name)
			elif route.type == "Offloading":
				expected = item_doc.destination == route.location
				processed = item_doc.status == "Offloaded"
				if expected and not processed:
					missing.append(item_doc.item_name or item_doc.name)

		if missing:
			frappe.msgprint(
				_("Warning: {0} item(s) at {1} were not {2}. Leftover / missing: {3}").format(
					len(missing),
					route.location,
					"loaded" if route.type == "Loading" else "offloaded",
					", ".join(missing),
				),
				indicator="orange",
				title=_("Missing Items"),
			)
		else:
			frappe.msgprint(
				_("All items for {0} at {1} were {2}.").format(
					route.type,
					route.location,
					"loaded" if route.type == "Loading" else "offloaded",
				),
				indicator="green",
				title=_("Completed"),
			)

	def _customer_user(self, customer):
		user = frappe.db.get_value("User", {"name": customer}, "name") or customer
		return user


@frappe.whitelist()
def send_stage_notifications(crossborder_name, stop_type, location, items, subject=None, message=None):
	cb = frappe.get_doc("Crossborder", crossborder_name)

	template_setting_field = (
		"goods_in_transit_whatsapp_template" if stop_type == "Loading" else "goods_arrived_whatsapp_template"
	)
	template_name = frappe.db.get_single_value("TransLogic Settings", template_setting_field)

	whatsapp_account = frappe.db.get_single_value("TransLogic Settings", "notification_whatsapp_account")
	if not whatsapp_account:
		whatsapp_account = frappe.db.get_value("WhatsApp Account", {"is_default": 1}, "name")

	tracking_url = frappe.db.get_single_value("TransLogic Settings", "tracking_url") or ""

	for item in items or []:
		item_name = item.get("item") or item.get("item_name") or item.get("name")
		if not item_name:
			continue
		try:
			item_doc = frappe.get_doc("Crossborder Item", item_name)
		except frappe.DoesNotExistError:
			continue

		receiver_no = (
			getattr(item_doc, "mobile_no", None)
			or getattr(item_doc, "phone", None)
			or getattr(item_doc, "contact_no", None)
		)
		if not receiver_no and item_doc.customer:
			receiver_no = frappe.db.get_value(
				"Customer", item_doc.customer, "mobile_no"
			) or frappe.db.get_value("Customer", item_doc.customer, "phone")

		if receiver_no and template_name:
			if stop_type == "Loading":
				body_values = [
					item_doc.customer_name or item_doc.customer or "Customer",
					item_doc.name,
					tracking_url,
				]
			else:
				body_values = [
					item_doc.customer_name or item_doc.customer or "Customer",
					item_doc.name,
					location,
				]

			message_payload = {
				"template_name": template_name,
				"body_values": body_values,
				"header": {},
				"buttons": [],
			}

			frappe.get_doc(
				{
					"doctype": "WhatsApp Message",
					"whatsapp_account": whatsapp_account,
					"to": receiver_no,
					"receiver_number": receiver_no,
					"template": template_name,
					"template_name": template_name,
					"message_type": "Template",
					"type": "Outgoing",
					"message": frappe.as_json(message_payload),
					"reference_doctype": "Crossborder Item",
					"reference_name": item_doc.name,
				}
			).insert(ignore_permissions=True)

	return {}
