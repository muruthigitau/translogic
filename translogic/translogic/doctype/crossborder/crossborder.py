# Copyright (c) 2026, David Gitau and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import now_datetime, today

from translogic.api.scanning import extract_item_code
from translogic.api.settings import get_company_defaults
from translogic.api.utils import default_company


class Crossborder(Document):
	def after_insert(self):
		self.update_status_from_routes()

	def validate(self):
		self.set_company()
		self.set_location_defaults()
		self.ensure_route_stops()
		self.update_status_from_routes()

	def set_company(self):
		"""Company drives the loading point, destination and route steps."""
		if not self.company:
			self.company = default_company()

	def set_location_defaults(self):
		if not self.company:
			return
		defaults = get_company_defaults(self.company)
		if not self.loading_point:
			self.loading_point = defaults.get("received_at")
		if not self.destination:
			self.destination = defaults.get("destination")

	def ensure_route_stops(self):
		"""Seed loading / offloading steps when the table is still empty.

		The steps are only derived from the two points once; after that the user
		owns the list (the hub sends it back explicitly when it edits them).
		"""
		if self.get("route_stops"):
			return

		expected = []
		if self.loading_point:
			expected.append(("Loading", self.loading_point))
		if self.destination:
			expected.append(("Offloading", self.destination))

		for stop_type, location in expected:
			self.append("route_stops", {"type": stop_type, "location": location, "status": "Pending"})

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
			frappe.throw(
				_("Crossborder Item {0} does not exist. Check the label.").format(frappe.bold(item_name))
			)

		match = next((d for d in (self.get("items") or []) if d.item == item_name), None)

		if route.type == "Offloading" and not match:
			frappe.throw(_("Item {0} is not part of this Crossborder.").format(frappe.bold(item_name)))

		item_doc = frappe.get_doc("Crossborder Item", item_name)

		if self.company and item_doc.company and item_doc.company != self.company:
			frappe.throw(
				_("Item {0} belongs to {1}, not {2}.").format(
					frappe.bold(item_name), frappe.bold(item_doc.company), frappe.bold(self.company)
				)
			)

		expected_status = "In Transit" if route.type == "Loading" else "Offloaded"
		if item_doc.status == expected_status:
			return {
				"item": item_name,
				"item_name": item_doc.item_name,
				"status": item_doc.status,
				"action": route.type,
				"warning": _("{0} was already {1}.").format(
					frappe.bold(item_name), "loaded" if route.type == "Loading" else "offloaded"
				),
			}

		if route.type == "Loading":
			if item_doc.status not in ("New", "Received", "Loading"):
				frappe.throw(
					_("Item {0} is {1} - only new or received items can be loaded.").format(
						frappe.bold(item_name), frappe.bold(item_doc.status)
					)
				)
			if item_doc.received_at and item_doc.received_at != route.location:
				frappe.throw(
					_("Item {0} was received at {1}, not {2}.").format(
						frappe.bold(item_doc.item_name or item_name),
						frappe.bold(item_doc.received_at),
						frappe.bold(route.location),
					)
				)
		else:
			if item_doc.destination and item_doc.destination != route.location:
				frappe.throw(
					_("Item {0} is destined for {1}, not {2}.").format(
						frappe.bold(item_doc.item_name or item_name),
						frappe.bold(item_doc.destination),
						frappe.bold(route.location),
					)
				)
			if item_doc.status != "In Transit":
				frappe.throw(
					_("Item {0} is {1} - it must be loaded before it can be offloaded.").format(
						frappe.bold(item_name), frappe.bold(item_doc.status or "New")
					)
				)

		if not match:
			self.append("items", {"item": item_name})

		frappe.db.set_value("Crossborder Item", item_doc.name, "status", expected_status)
		self.save(ignore_permissions=True)

		return {
			"item": item_name,
			"item_name": item_doc.item_name,
			"status": expected_status,
			"action": route.type,
			"location": route.location,
			"scanned": len(self.get("items") or []),
		}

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

		missing = self._warn_missing_items(route)

		processed_items = [d.item for d in (self.get("items") or []) if d.item]
		if processed_items:
			self._notify_route_completion(route, processed_items)

		self.update_status_from_routes()
		self.save(ignore_permissions=True)
		frappe.msgprint(_("Completed: {0} at {1}").format(route.type, route.location))
		return {
			"route": route.name,
			"type": route.type,
			"location": route.location,
			"missing": missing,
		}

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
		"""Accept a bare name or any payload (e.g. a tracking URL) holding one."""
		item_name = extract_item_code(code)
		if not item_name:
			frappe.throw(
				_('Could not read a crossborder item code from "{0}".').format(frappe.bold(str(code)[:60]))
			)
		return item_name

	def _notify_route_completion(self, route, item_names):
		"""Send the stage WhatsApp template when the WhatsApp app is installed."""
		if not frappe.db.exists("DocType", "WhatsApp Message"):
			return

		item_docs = {}
		for name in item_names:
			try:
				item_docs[name] = frappe.get_doc("Crossborder Item", name)
			except frappe.DoesNotExistError:
				continue

		by_customer = {}
		for doc in item_docs.values():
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

		for docs in by_customer.values():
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
		"""Items that should have moved at ``route`` but did not. Returns their names."""
		missing = []

		for d in self.get("items") or []:
			try:
				item_doc = frappe.get_doc("Crossborder Item", d.item)
			except frappe.DoesNotExistError:
				continue

			if route.type == "Loading":
				expected = item_doc.received_at == route.location
				processed = item_doc.status in ("In Transit", "Offloaded", "Dispatched")
				if expected and not processed:
					missing.append(item_doc.item_name or item_doc.name)
			elif route.type == "Offloading":
				expected = item_doc.destination == route.location
				processed = item_doc.status in ("Offloaded", "Dispatched")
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

		return missing

	def _customer_user(self, customer):
		user = frappe.db.get_value("User", {"name": customer}, "name") or customer
		return user


@frappe.whitelist()
def send_stage_notifications(crossborder_name, stop_type, location, items, subject=None, message=None):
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
