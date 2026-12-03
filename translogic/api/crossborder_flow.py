"""Crossborder journey flow for the hub.

A journey moves crossborder items from a loading point to a destination through
two steps: loading, then offloading. Both points default from TransLogic Settings
for the selected company and stay editable; the steps are rebuilt from them while
nothing has started yet.

Every step is driven by scans (hardware scanner or phone camera). A scan both
validates the item (company, expected point, current status) and moves it.
"""

import frappe
from frappe import _
from frappe.utils import today

from translogic.api.settings import get_all_company_defaults, get_company_defaults
from translogic.api.utils import default_company, parse_json, require_permission

DOCTYPE = "Crossborder"

HEADER_FIELDS = (
	"name",
	"company",
	"status",
	"current_action",
	"loading_point",
	"destination",
	"vehicle",
	"driver",
	"loaded_at",
	"offloaded_at",
	"naming_series",
	"docstatus",
)

ITEM_FIELDS = (
	"name",
	"item_name",
	"status",
	"company",
	"customer",
	"customer_name",
	"received_at",
	"destination",
	"weight",
	"packaging_type",
	"description",
)

EDITABLE = ("company", "loading_point", "destination", "vehicle", "driver", "remarks")


def _item_details(names):
	if not names:
		return {}
	rows = frappe.get_all(
		"Crossborder Item",
		filters={"name": ("in", names)},
		fields=list(ITEM_FIELDS),
	)
	return {row.name: row for row in rows}


def _stop_payload(stop, current, next_route):
	action = None
	if current and stop.name == current.name:
		action = "end"
	elif next_route and stop.name == next_route.name:
		action = "start"
	return {
		"name": stop.name,
		"type": stop.type,
		"location": stop.location,
		"status": stop.status,
		"planned_date": stop.planned_date,
		"actual_date": stop.actual_date,
		"start_time": stop.start_time,
		"end_time": stop.end_time,
		"remarks": stop.remarks,
		"action": action,
	}


def serialize(doc):
	current = doc.get_current_route()
	next_route = doc.get_next_route()
	stops = [_stop_payload(stop, current, next_route) for stop in (doc.get("route_stops") or [])]

	names = [row.item for row in (doc.get("items") or []) if row.item]
	details = _item_details(names)
	items = [details[name] for name in names if name in details]

	done = [item for item in items if item.status in ("Offloaded", "Dispatched")]
	return {
		**{field: doc.get(field) for field in HEADER_FIELDS},
		"route_stops": stops,
		"items": items,
		"state": {
			"status": doc.status,
			"current_action": doc.current_action,
			"current_route": next((s for s in stops if s["action"] == "end"), None),
			"next_route": next((s for s in stops if s["action"] == "start"), None),
			"can_scan": bool(current),
			"scan_action": current.type if current else None,
			"items_total": len(items),
			"items_done": len(done),
			"completed": doc.status == "Offloaded",
		},
	}


def _apply_route_stops(doc, stops):
	"""Replace the step list with ``stops`` while nothing has started yet."""
	if not stops:
		return
	if any(stop.status != "Pending" for stop in (doc.get("route_stops") or [])):
		frappe.throw(
			_("The journey has already started, so its steps cannot be changed."),
			frappe.ValidationError,
		)

	doc.set("route_stops", [])
	for stop in stops:
		stop_type = (stop or {}).get("type")
		location = (stop or {}).get("location")
		if stop_type not in ("Loading", "Offloading") or not location:
			continue
		doc.append("route_stops", {"type": stop_type, "location": location, "status": "Pending"})


@frappe.whitelist()
def get_crossborder_bootstrap(company=None):
	company = company or default_company()
	defaults = get_company_defaults(company)
	return {
		"company": company,
		"companies": frappe.get_all("Company", pluck="name", order_by="name asc"),
		"company_defaults": get_all_company_defaults(),
		"loading_point": defaults.get("received_at"),
		"destination": defaults.get("destination"),
		"locations": frappe.get_all("Location", pluck="name", order_by="name asc"),
		"vehicles": (
			frappe.get_all("Vehicle", pluck="name", limit_page_length=0, order_by="name asc")
			if frappe.db.exists("DocType", "Vehicle")
			else []
		),
		"drivers": (
			frappe.get_all("Driver", pluck="name", limit_page_length=0, order_by="name asc")
			if frappe.db.exists("DocType", "Driver")
			else []
		),
		"today": today(),
	}


@frappe.whitelist()
def get_crossborder(name):
	return serialize(_get_doc(name))


@frappe.whitelist()
def create_crossborder(payload=None):
	payload = parse_json(payload, {})
	require_permission(DOCTYPE, "create")

	doc = frappe.new_doc(DOCTYPE)
	for field in EDITABLE:
		if payload.get(field):
			doc.set(field, payload[field])
	if payload.get("naming_series"):
		doc.naming_series = payload["naming_series"]
	_apply_route_stops(doc, payload.get("route_stops"))
	doc.insert()
	return serialize(doc)


@frappe.whitelist()
def save_crossborder(name, payload=None):
	payload = parse_json(payload, {})
	doc = _get_doc(name)
	require_permission(DOCTYPE, "write", doc)

	changes = {field: payload[field] for field in EDITABLE if field in payload}
	point_changed = ("loading_point" in changes and changes["loading_point"] != doc.loading_point) or (
		"destination" in changes and changes["destination"] != doc.destination
	)
	started = any(stop.status != "Pending" for stop in (doc.get("route_stops") or []))
	if point_changed and started:
		frappe.throw(
			_("The journey has already started, so the loading point and destination are locked."),
			frappe.ValidationError,
		)

	for field, value in changes.items():
		doc.set(field, value)
	_apply_route_stops(doc, payload.get("route_stops"))
	doc.save()
	return serialize(doc)


def _get_doc(name):
	if not frappe.db.exists(DOCTYPE, name):
		frappe.throw(_("Crossborder {0} was not found.").format(frappe.bold(name)), frappe.ValidationError)
	doc = frappe.get_doc(DOCTYPE, name)
	require_permission(DOCTYPE, "read", doc)
	return doc


@frappe.whitelist()
def start_route(name, route=None):
	doc = _get_doc(name)
	require_permission(DOCTYPE, "write", doc)
	doc.start_route_action(route)
	frappe.clear_messages()
	return serialize(doc)


@frappe.whitelist()
def end_route(name, route=None):
	doc = _get_doc(name)
	require_permission(DOCTYPE, "write", doc)
	result = doc.end_route_action(route)
	frappe.clear_messages()
	payload = serialize(doc)
	payload["missing"] = result.get("missing") or []
	return payload


@frappe.whitelist()
def scan_crossborder_item(name, code):
	"""Validate a scanned label and move the item along the running step."""
	doc = _get_doc(name)
	require_permission(DOCTYPE, "write", doc)
	result = doc.scan_item(code)
	frappe.clear_messages()
	payload = serialize(doc)
	payload["scan"] = result
	return payload


@frappe.whitelist()
def remove_crossborder_item(name, item):
	doc = _get_doc(name)
	require_permission(DOCTYPE, "write", doc)
	doc.set("items", [row for row in (doc.get("items") or []) if row.item != item])
	doc.save()
	return serialize(doc)


@frappe.whitelist()
def delete_crossborder(name):
	doc = _get_doc(name)
	require_permission(DOCTYPE, "delete", doc)
	started = any(stop.status != "Pending" for stop in (doc.get("route_stops") or []))
	if started:
		frappe.throw(_("Journeys that have started cannot be deleted."), frappe.ValidationError)
	frappe.delete_doc(DOCTYPE, name)
	return {"deleted": name}
