"""Delivery Note flow for the hub.

A delivery note hands crossborder items over at a collection point. Items are
picked for one customer, one company and one destination (the collection point),
and they must be sitting in the "Ready For Collection" status. Items can be
added by hand or pulled from the customer's invoice / order.
"""

import frappe
from frappe import _
from frappe.utils import cint, flt, getdate, strip_html, today

from translogic.api.crossborder import assert_no_duplicates, assert_not_reused
from translogic.api.item import default_uom, erpnext_item_for
from translogic.api.settings import get_all_company_defaults, get_company_defaults
from translogic.api.utils import (
	as_list,
	default_company,
	doc_meta,
	parse_json,
	require_permission,
)

DELIVERY_STATUS = "Ready For Collection"
SOURCE_TYPES = ("Sales Invoice", "Sales Order")

DN_FIELDS = (
	"customer",
	"customer_name",
	"company",
	"currency",
	"posting_date",
	"status",
	"docstatus",
	"grand_total",
	"total_qty",
	"remarks",
)

EDITABLE_FIELDS = ("posting_date", "remarks")


def _child_doctype(source_doctype):
	return f"{source_doctype} Item"


def _default_warehouse(company, item_code):
	warehouse = frappe.db.get_value(
		"Item Default", {"parent": item_code, "company": company}, "default_warehouse"
	)
	if warehouse:
		return warehouse
	return frappe.db.get_value("Warehouse", {"company": company, "is_group": 0, "disabled": 0}, "name")


def _get_item(name):
	if not frappe.db.exists("Crossborder Item", name):
		frappe.throw(_("Crossborder Item {0} does not exist").format(name), frappe.ValidationError)
	return frappe.get_doc("Crossborder Item", name)


@frappe.whitelist()
def get_delivery_bootstrap(company=None):
	"""Companies, locations and the per-company collection point defaults."""
	company = company or default_company()
	defaults = get_company_defaults(company)
	return {
		"company": company,
		"companies": frappe.get_all("Company", pluck="name", order_by="name asc"),
		"company_defaults": get_all_company_defaults(),
		"collection_point": defaults.get("destination"),
		"locations": frappe.get_all("Location", pluck="name", order_by="name asc"),
		"posting_date": today(),
		"status": DELIVERY_STATUS,
		"source_types": list(SOURCE_TYPES),
		"currencies": frappe.get_all("Currency", filters={"enabled": 1}, pluck="name", order_by="name asc"),
	}


@frappe.whitelist()
def search_delivery_items(search="", customer=None, company=None, destination=None, limit=30, exclude=None):
	"""Crossborder items that may be handed over for this customer/location.

	``exclude`` drops items already on the delivery note.
	"""
	if not customer or not destination:
		return []

	filters = {
		"customer": customer,
		"destination": destination,
		"status": DELIVERY_STATUS,
	}
	if company and frappe.get_meta("Crossborder Item").has_field("company"):
		filters["company"] = company

	skip = [name for name in as_list(exclude) if isinstance(name, str) and name]
	if skip:
		filters["name"] = ("not in", skip)

	or_filters = []
	if search:
		or_filters = [
			["Crossborder Item", "name", "like", f"%{search}%"],
			["Crossborder Item", "item_name", "like", f"%{search}%"],
			["Crossborder Item", "weight", "like", f"%{search}%"],
			["Crossborder Item", "packaging_type", "like", f"%{search}%"],
		]

	rows = frappe.get_list(
		"Crossborder Item",
		filters=filters,
		or_filters=or_filters,
		fields=[
			"name",
			"item_name",
			"company",
			"status",
			"destination",
			"weight",
			"packaging_type",
			"customer",
			"customer_name",
			"price",
			"quantity",
			"description",
		],
		order_by="modified desc",
		limit_page_length=min(max(int(limit or 30), 1), 100),
	)
	for row in rows:
		row["description"] = frappe.utils.strip_html(row.get("description") or "")
	return rows


@frappe.whitelist()
def get_delivery_source_items(source_doctype, source_name):
	"""Rows of an invoice/order that can be handed over, with item details."""
	if source_doctype not in SOURCE_TYPES:
		frappe.throw(_("Unsupported source type: {0}").format(source_doctype), frappe.ValidationError)
	require_permission(source_doctype, "read")

	doc = frappe.get_doc(source_doctype, source_name)
	if doc.docstatus != 1:
		frappe.throw(
			_("Submit {0} {1} before pulling its items").format(_(source_doctype), frappe.bold(source_name)),
			frappe.ValidationError,
		)

	items = doc.get("items") or []
	names = [row.get("crossborder_item") for row in items if row.get("crossborder_item")]
	meta = (
		{
			row.name: row
			for row in frappe.get_all(
				"Crossborder Item",
				filters={"name": ("in", names)},
				fields=[
					"name",
					"item_name",
					"status",
					"destination",
					"description",
					"price",
					"customer",
					"company",
				],
			)
		}
		if names
		else {}
	)

	lines = []
	for row in items:
		xbi = meta.get(row.get("crossborder_item"))
		if not xbi:
			continue
		pending = flt(row.qty) - flt(row.delivered_qty)
		if pending <= 0:
			continue
		lines.append(
			{
				"crossborder_item": xbi.name,
				"item_name": xbi.item_name or row.item_name,
				"description": strip_html(row.get("description") or xbi.description or ""),
				"qty": pending,
				"rate": flt(row.rate) or flt(xbi.price),
				"status": xbi.status,
				"destination": xbi.destination,
				"source_doctype": source_doctype,
				"source_name": source_name,
				"source_row": row.name,
				"against_sales_invoice": row.get("against_sales_invoice") or doc.name
				if source_doctype == "Sales Invoice"
				else None,
				"against_sales_order": row.get("sales_order")
				if source_doctype == "Sales Invoice"
				else doc.name,
				"so_detail": row.get("so_detail") if source_doctype == "Sales Invoice" else row.name,
				"si_detail": row.name if source_doctype == "Sales Invoice" else None,
			}
		)

	return {"doctype": source_doctype, "name": source_name, "lines": lines}


@frappe.whitelist()
def list_delivery_sources(customer, company=None, source_type="Sales Invoice", search="", limit=20):
	"""Invoices or orders that still have crossborder items to hand over."""
	if not customer:
		return []
	if source_type not in SOURCE_TYPES:
		frappe.throw(_("Unsupported source type: {0}").format(source_type), frappe.ValidationError)

	filters = {"customer": customer, "docstatus": 1}
	if company:
		filters["company"] = company
	parents = frappe.get_all(
		"Sales Invoice" if source_type == "Sales Invoice" else "Sales Order",
		filters=filters,
		pluck="name",
		order_by="posting_date desc" if source_type == "Sales Invoice" else "transaction_date desc",
		limit_page_length=0,
	)
	if not parents:
		return []

	child = _child_doctype(source_type)
	if not frappe.get_meta(child).has_field("crossborder_item"):
		return []

	rows = frappe.get_all(
		child,
		filters={
			"parent": ("in", parents),
			"parenttype": source_type,
			"crossborder_item": ("is", "set"),
			"docstatus": 1,
		},
		fields=["parent", "crossborder_item", "qty", "delivered_qty"],
		limit_page_length=0,
	)

	pending = {}
	for row in rows:
		if flt(row.qty) - flt(row.delivered_qty) <= 0:
			continue
		pending.setdefault(row.parent, set()).add(row.crossborder_item)

	if not pending:
		return []

	date_field = "posting_date" if source_type == "Sales Invoice" else "transaction_date"
	sources = frappe.get_all(
		source_type,
		filters={"name": ("in", sorted(pending))},
		fields=["name", date_field, "grand_total", "currency", "customer_name"],
		order_by=f"{date_field} desc",
		limit_page_length=min(max(int(limit or 20), 1), 50),
	)

	search = (search or "").strip().lower()
	results = []
	for row in sources:
		if search and search not in (row.name or "").lower():
			continue
		results.append(
			{
				"doctype": source_type,
				"name": row.name,
				"date": row.get(date_field),
				"grand_total": flt(row.grand_total),
				"currency": row.currency,
				"customer_name": row.customer_name,
				"item_count": len(pending.get(row.name, [])),
			}
		)
	return results


def _load_items(payloads):
	items = []
	for payload in payloads:
		payload = parse_json(payload, {})
		name = payload.get("crossborder_item")
		qty = flt(payload.get("qty"))
		if not name or qty <= 0:
			continue
		items.append((_get_item(name), payload, qty))

	if not items:
		frappe.throw(_("Add at least one crossborder item"), frappe.ValidationError)

	names = [xbi.name for xbi, _, _ in items]
	assert_no_duplicates(names)
	assert_not_reused("Delivery Note", names)
	return items


def _validate_items(items, customer, company, collection_point):
	for xbi, _payload, _qty in items:
		if xbi.get("customer") and xbi.get("customer") != customer:
			frappe.throw(
				_("Crossborder Item {0} belongs to customer {1}").format(
					frappe.bold(xbi.name), frappe.bold(xbi.get("customer"))
				),
				frappe.ValidationError,
			)
		if company and xbi.get("company") and xbi.get("company") != company:
			frappe.throw(
				_("Crossborder Item {0} belongs to company {1}").format(
					frappe.bold(xbi.name), frappe.bold(xbi.get("company"))
				),
				frappe.ValidationError,
			)
		if collection_point and xbi.get("destination") and xbi.get("destination") != collection_point:
			frappe.throw(
				_("Crossborder Item {0} is at {1}, not at the collection point {2}").format(
					frappe.bold(xbi.name),
					frappe.bold(xbi.get("destination")),
					frappe.bold(collection_point),
				),
				frappe.ValidationError,
			)
		if xbi.get("status") != DELIVERY_STATUS:
			frappe.throw(
				_("Crossborder Item {0} is {1}; only {2} items can be delivered").format(
					frappe.bold(xbi.name),
					frappe.bold(xbi.get("status") or _("not ready")),
					_(DELIVERY_STATUS),
				),
				frappe.ValidationError,
			)


def _build_row(xbi, payload, company, qty):
	item_code = erpnext_item_for(xbi, company)
	rate = payload.get("rate")
	rate = flt(rate) if rate not in (None, "") else flt(xbi.price)
	row = {
		"item_code": item_code,
		"item_name": xbi.item_name,
		"description": payload.get("description") or xbi.description or xbi.item_name,
		"qty": qty,
		"rate": rate,
		"uom": frappe.db.get_value("Item", item_code, "stock_uom") or default_uom(),
		"conversion_factor": 1,
		"crossborder_item": xbi.name,
	}

	warehouse = _default_warehouse(company, item_code)
	if warehouse:
		row["warehouse"] = warehouse

	payload = parse_json(payload, {})
	source_doctype = payload.get("source_doctype")
	if source_doctype == "Sales Invoice":
		row["against_sales_invoice"] = payload.get("source_name")
		row["si_detail"] = payload.get("source_row")
		if payload.get("against_sales_order"):
			row["against_sales_order"] = payload["against_sales_order"]
		if payload.get("so_detail"):
			row["so_detail"] = payload["so_detail"]
	elif source_doctype == "Sales Order":
		row["against_sales_order"] = payload.get("source_name")
		row["so_detail"] = payload.get("source_row")
	return row


@frappe.whitelist()
def create_delivery_note(data):
	"""Create a draft delivery note for one collection point."""
	require_permission("Delivery Note", "create")
	data = parse_json(data, {})

	customer = data.get("customer")
	if not customer or not frappe.db.exists("Customer", customer):
		frappe.throw(_("Select a valid customer"), frappe.ValidationError)

	company = data.get("company") or default_company()
	if not company:
		frappe.throw(
			_("No company is configured on this site. Create a Company first."),
			frappe.ValidationError,
		)

	collection_point = data.get("collection_point")
	if not collection_point:
		frappe.throw(_("Select the collection point"), frappe.ValidationError)

	items = _load_items(as_list(data.get("items")))
	_validate_items(items, customer, company, collection_point)

	dn = frappe.new_doc("Delivery Note")
	dn.customer = customer
	dn.customer_name = frappe.db.get_value("Customer", customer, "customer_name")
	dn.company = company
	dn.posting_date = getdate(data.get("posting_date")) if data.get("posting_date") else today()
	dn.set_posting_time = 1
	dn.ignore_pricing_rule = 1
	dn.remarks = data.get("remarks") or None

	warehouse = None
	for xbi, payload, qty in items:
		row = _build_row(xbi, payload, company, qty)
		warehouse = warehouse or row.get("warehouse")
		dn.append("items", row)

	if warehouse:
		dn.set_warehouse = warehouse

	dn.insert()
	return get_delivery_note(dn.name)


def _item_meta(names):
	if not names:
		return {}
	return {
		row.name: row
		for row in frappe.get_all(
			"Crossborder Item",
			filters={"name": ("in", names)},
			fields=["name", "status", "destination", "customer", "company", "price"],
		)
	}


@frappe.whitelist()
def get_delivery_note(name):
	doc = frappe.get_doc("Delivery Note", name)
	require_permission("Delivery Note", "read", doc)

	names = [row.get("crossborder_item") for row in doc.items if row.get("crossborder_item")]
	meta = _item_meta(names)

	lines = []
	for row in doc.items:
		item = meta.get(row.get("crossborder_item"), {})
		lines.append(
			{
				"row_name": row.name,
				"item_code": row.item_code,
				"item_name": row.item_name,
				"description": row.get("description") or "",
				"qty": flt(row.qty),
				"rate": flt(row.rate),
				"amount": flt(row.amount),
				"uom": row.get("uom"),
				"crossborder_item": row.get("crossborder_item"),
				"item_status": item.get("status"),
				"destination": item.get("destination"),
				"against_sales_invoice": row.get("against_sales_invoice"),
				"against_sales_order": row.get("against_sales_order"),
			}
		)

	return {
		"doctype": "Delivery Note",
		"name": doc.name,
		"docstatus": doc.docstatus,
		"fields": {field: doc.get(field) for field in DN_FIELDS},
		"lines": lines,
		"links": {
			"sales_invoices": sorted(
				{row.get("against_sales_invoice") for row in doc.items if row.get("against_sales_invoice")}
			),
			"sales_orders": sorted(
				{row.get("against_sales_order") for row in doc.items if row.get("against_sales_order")}
			),
		},
		"permissions": {
			"write": frappe.has_permission("Delivery Note", "write", doc=doc),
			"submit": frappe.has_permission("Delivery Note", "submit", doc=doc),
			"cancel": frappe.has_permission("Delivery Note", "cancel", doc=doc),
			"delete": frappe.has_permission("Delivery Note", "delete", doc=doc),
		},
		"meta": doc_meta(doc),
	}


@frappe.whitelist()
def save_delivery_note(name, data):
	"""Edit a draft delivery note: header, quantities, and add/remove items."""
	doc = frappe.get_doc("Delivery Note", name)
	require_permission("Delivery Note", "write", doc)
	if doc.docstatus != 0:
		frappe.throw(_("Only draft delivery notes can be edited"), frappe.ValidationError)

	data = parse_json(data, {})
	for field in EDITABLE_FIELDS:
		if field in data:
			doc.set(field, data.get(field) or None)

	collection_point = data.get("collection_point")
	rows = {row.name: row for row in doc.items}
	kept = set()

	for payload in as_list(data.get("items")):
		payload = parse_json(payload, {})
		row_name = payload.get("row_name")

		if row_name and row_name in rows:
			row = rows[row_name]
			kept.add(row_name)
			_apply_qty(row, payload.get("qty"))
			if payload.get("rate") is not None:
				row.rate = max(flt(payload.get("rate")), 0)
			if payload.get("description") is not None:
				row.description = payload.get("description")
			continue

		xbi_name = payload.get("crossborder_item")
		if not xbi_name:
			continue

		xbi = _get_item(xbi_name)
		qty = flt(payload.get("qty"))
		if qty <= 0:
			frappe.throw(
				_("{0}: quantity must be greater than zero").format(frappe.bold(xbi_name)),
				frappe.ValidationError,
			)
		_validate_items([(xbi, payload, qty)], doc.customer, doc.company, collection_point)
		assert_not_reused("Delivery Note", [xbi_name], exclude=("Delivery Note", doc.name))
		doc.append("items", _build_row(xbi, payload, doc.company, qty))

	# Anything the caller did not send back is treated as removed.
	for row_name, row in rows.items():
		if row_name not in kept:
			doc.remove(row)

	if not doc.get("items"):
		frappe.throw(_("Add at least one crossborder item"), frappe.ValidationError)

	doc.save()
	return get_delivery_note(name)


def _apply_qty(row, value):
	if value is None:
		return
	qty = flt(value)
	if qty <= 0:
		frappe.throw(
			_("Row #{0}: quantity must be greater than zero").format(row.idx),
			frappe.ValidationError,
		)
	row.qty = qty


@frappe.whitelist()
def check_delivery_note(name, collection_point=None):
	"""Pre-submit checks: blocking errors plus a "still waiting" warning list."""
	doc = frappe.get_doc("Delivery Note", name)
	require_permission("Delivery Note", "read", doc)

	errors = []
	warnings = []
	scheduled = []

	for row in doc.items:
		xbi_name = row.get("crossborder_item")
		if not xbi_name:
			continue
		scheduled.append(xbi_name)
		item = frappe.db.get_value(
			"Crossborder Item",
			xbi_name,
			["status", "destination", "customer", "company"],
			as_dict=True,
		)
		if not item:
			errors.append(_("Row #{0}: Crossborder Item {1} no longer exists").format(row.idx, xbi_name))
			continue
		if item.status != DELIVERY_STATUS:
			errors.append(
				_("{0} is {1} — only {2} items can be delivered").format(
					frappe.bold(xbi_name),
					frappe.bold(item.status or _("not ready")),
					_(DELIVERY_STATUS),
				)
			)
		if collection_point and item.destination and item.destination != collection_point:
			errors.append(
				_("{0} is at {1}, not at {2}").format(
					frappe.bold(xbi_name),
					frappe.bold(item.destination),
					frappe.bold(collection_point),
				)
			)
		if item.customer and item.customer != doc.customer:
			errors.append(
				_("{0} belongs to customer {1}").format(frappe.bold(xbi_name), frappe.bold(item.customer))
			)

	filters = {"customer": doc.customer, "status": DELIVERY_STATUS}
	if collection_point:
		filters["destination"] = collection_point
	if doc.company and frappe.get_meta("Crossborder Item").has_field("company"):
		filters["company"] = doc.company

	waiting = [
		name
		for name in frappe.get_all(
			"Crossborder Item", filters=filters, pluck="name", limit=50, order_by="modified asc"
		)
		if name not in scheduled
	]

	if waiting:
		location = collection_point or frappe.db.get_value("Crossborder Item", waiting[0], "destination")
		warnings.append(
			_("{0} more item(s) for {1} are {2} at {3} but are not on this delivery note: {4}").format(
				len(waiting),
				frappe.bold(doc.customer),
				_(DELIVERY_STATUS),
				frappe.bold(location or ""),
				", ".join(waiting[:10]) + ("…" if len(waiting) > 10 else ""),
			)
		)

	return {"errors": errors, "warnings": warnings, "waiting": waiting}


@frappe.whitelist()
def submit_delivery_note(name, collection_point=None, ignore_warnings=0):
	doc = frappe.get_doc("Delivery Note", name)
	require_permission("Delivery Note", "submit", doc)
	if doc.docstatus != 0:
		frappe.throw(_("Only draft delivery notes can be submitted"), frappe.ValidationError)

	result = check_delivery_note(name, collection_point)
	if result["errors"]:
		frappe.throw("<br>".join(result["errors"]), frappe.ValidationError)

	if result["warnings"] and not cint(ignore_warnings):
		return {
			"doctype": "Delivery Note",
			"name": name,
			"submitted": False,
			"warnings": result["warnings"],
		}

	doc.submit()
	_mark_items_status(doc, "Dispatched")
	payload = get_delivery_note(name)
	payload["submitted"] = True
	return payload


def _mark_items_status(doc, status):
	"""Keep the crossborder items in step with the delivery note lifecycle."""
	for row in doc.get("items") or []:
		xbi = row.get("crossborder_item")
		if xbi and frappe.db.exists("Crossborder Item", xbi):
			frappe.db.set_value("Crossborder Item", xbi, "status", status, update_modified=False)


@frappe.whitelist()
def scan_delivery_item(code, customer=None, company=None, collection_point=None, exclude=None):
	"""Validate a scanned code against the delivery note being assembled.

	Returns the line payload the hub appends plus any soft warnings, and raises a
	readable error when the item cannot be delivered here.
	"""
	from translogic.api.scanning import resolve_item

	xbi, item_name = resolve_item(code)

	if customer and xbi.get("customer") and xbi.customer != customer:
		frappe.throw(
			_("Item {0} belongs to {1}, not {2}.").format(
				frappe.bold(item_name), frappe.bold(xbi.customer_name or xbi.customer), frappe.bold(customer)
			),
			frappe.ValidationError,
		)
	if company and xbi.get("company") and xbi.company != company:
		frappe.throw(
			_("Item {0} belongs to {1}, not {2}.").format(
				frappe.bold(item_name), frappe.bold(xbi.company), frappe.bold(company)
			),
			frappe.ValidationError,
		)
	if collection_point and xbi.get("destination") and xbi.destination != collection_point:
		frappe.throw(
			_("Item {0} is at {1}, not at the collection point {2}.").format(
				frappe.bold(item_name), frappe.bold(xbi.destination), frappe.bold(collection_point)
			),
			frappe.ValidationError,
		)
	if xbi.status != DELIVERY_STATUS:
		frappe.throw(
			_("Item {0} is {1}; only {2} items can be delivered.").format(
				frappe.bold(item_name), frappe.bold(xbi.status or _("not ready")), _(DELIVERY_STATUS)
			),
			frappe.ValidationError,
		)

	already = [name for name in as_list(exclude) if isinstance(name, str) and name]
	if item_name in already:
		frappe.throw(
			_("Item {0} is already on this delivery note.").format(frappe.bold(item_name)),
			frappe.ValidationError,
		)

	return {
		"item": {
			"crossborder_item": xbi.name,
			"item_name": xbi.item_name,
			"description": strip_html(xbi.description or "") or xbi.item_name,
			"qty": flt(xbi.quantity) or 1,
			"rate": flt(xbi.price),
			"item_status": xbi.status,
			"destination": xbi.destination,
			"customer": xbi.customer,
		},
		"warnings": [],
	}


@frappe.whitelist()
def cancel_delivery_note(name):
	doc = frappe.get_doc("Delivery Note", name)
	require_permission("Delivery Note", "cancel", doc)
	if doc.docstatus != 1:
		frappe.throw(_("Only submitted delivery notes can be cancelled"), frappe.ValidationError)
	doc.cancel()
	_mark_items_status(doc, DELIVERY_STATUS)
	return get_delivery_note(name)


@frappe.whitelist()
def delete_delivery_note(name):
	doc = frappe.get_doc("Delivery Note", name)
	require_permission("Delivery Note", "delete", doc)
	if doc.docstatus != 0:
		frappe.throw(_("Cancel the delivery note before deleting it"), frappe.ValidationError)
	frappe.delete_doc("Delivery Note", name)
	return {"deleted": name}
