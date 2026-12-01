"""Quotation / Sales Order API for the TransLogic hub.

The hub captures a deliberately small header (customer, crossborder supplier,
dates, currency, bank) and a list of Crossborder Items, then maps everything
onto the standard ERPNext documents so accounting, taxes and statuses keep
working untouched. The customer is always a real Customer; the Crossborder
Supplier is a separate, optional link.
"""

import frappe
from frappe import _
from frappe.utils import add_days, cint, flt, strip_html, today

from translogic.api.item import create_item_from_trade_row, default_item_group
from translogic.api.utils import as_list, doc_meta, list_records, parse_json, require_permission

TRADE_DOCTYPES = ("Quotation", "Sales Order")

COMMON_FIELDS = [
	"company",
	"currency",
	"transaction_date",
	"total_qty",
	"total",
	"grand_total",
	"rounded_total",
	"status",
	"docstatus",
	"terms",
]

DOCTYPE_FIELDS = {
	"Quotation": ["party_name", "valid_till", "selling_price_list", "order_type", "crossborder_supplier"],
	"Sales Order": [
		"customer",
		"customer_name",
		"delivery_date",
		"selling_price_list",
		"po_no",
		"crossborder_supplier",
	],
}


def _validate_doctype(doctype):
	if doctype not in TRADE_DOCTYPES:
		frappe.throw(_("Unsupported document type: {0}").format(doctype), frappe.ValidationError)


def _default_company():
	return (
		frappe.defaults.get_user_default("Company")
		or frappe.defaults.get_global_default("company")
		or frappe.db.get_value("Company", {}, "name")
	)


def _default_currency(company=None):
	if company:
		currency = frappe.db.get_value("Company", company, "default_currency")
		if currency:
			return currency
	return frappe.defaults.get_global_default("currency")


@frappe.whitelist()
def get_trade_bootstrap(doctype="Quotation"):
	_validate_doctype(doctype)
	company = _default_company()
	return {
		"doctype": doctype,
		"company": company,
		"currency": _default_currency(company),
		"transaction_date": today(),
		"valid_till": add_days(today(), 30),
		"delivery_date": add_days(today(), 7),
		"companies": frappe.get_all("Company", pluck="name", order_by="name asc"),
		"currencies": frappe.get_all("Currency", filters={"enabled": 1}, pluck="name", order_by="name asc"),
		"price_lists": frappe.get_all(
			"Price List", filters={"selling": 1, "enabled": 1}, pluck="name", order_by="name asc"
		),
		"bank_accounts": frappe.get_all(
			"Bank Account",
			filters={"company": company} if company else {},
			pluck="name",
			order_by="name asc",
		),
		"item_groups": frappe.get_all(
			"Item Group", filters={"is_group": 0}, pluck="name", order_by="name asc"
		),
	}


@frappe.whitelist()
def list_trade_documents(
	doctype,
	search="",
	status=None,
	customer=None,
	crossborder_supplier=None,
	from_date=None,
	to_date=None,
	start=0,
	page_length=25,
):
	_validate_doctype(doctype)
	customer_field = "party_name" if doctype == "Quotation" else "customer"
	filters = []
	if status:
		filters.append(["status", "=", status])
	if customer:
		filters.append([customer_field, "=", customer])
	if crossborder_supplier:
		filters.append(["crossborder_supplier", "=", crossborder_supplier])
	if from_date:
		filters.append(["transaction_date", ">=", from_date])
	if to_date:
		filters.append(["transaction_date", "<=", to_date])

	fields = COMMON_FIELDS + DOCTYPE_FIELDS[doctype]
	search_fields = (
		["name", "party_name", "customer_name"]
		if doctype == "Quotation"
		else ["name", "customer", "customer_name"]
	)
	return list_records(
		doctype,
		fields=fields,
		search=search,
		search_fields=search_fields,
		filters=filters,
		start=start,
		page_length=page_length,
	)


@frappe.whitelist()
def get_trade_document(doctype, name=None):
	_validate_doctype(doctype)
	if not name:
		return {
			"doctype": doctype,
			"name": None,
			"docstatus": 0,
			"fields": {},
			"lines": [],
			"neighbours": {"previous": None, "next": None},
			"meta": {},
		}

	doc = frappe.get_doc(doctype, name)
	require_permission(doctype, "read", doc)

	fields = {field: doc.get(field) for field in COMMON_FIELDS + DOCTYPE_FIELDS[doctype]}
	for field in ("crossborder_supplier", "bank_account"):
		if doc.meta.has_field(field):
			fields[field] = doc.get(field)
	fields["customer"] = doc.get("party_name") if doctype == "Quotation" else doc.get("customer")

	lines = []
	item_names = [
		row.get("crossborder_item") for row in doc.get("items") or [] if row.get("crossborder_item")
	]
	item_meta = (
		{
			row.name: row
			for row in frappe.get_all(
				"Crossborder Item",
				filters={"name": ["in", item_names]},
				fields=["name", "weight", "packaging_type", "description"],
			)
		}
		if item_names
		else {}
	)
	for row in doc.get("items") or []:
		meta = item_meta.get(row.get("crossborder_item"), {})
		lines.append(
			{
				"row_name": row.name,
				"crossborder_item": row.get("crossborder_item"),
				"item_code": row.item_code,
				"item_name": row.item_name,
				"description": strip_html(row.get("description") or meta.get("description") or ""),
				"weight": meta.get("weight"),
				"packaging_type": meta.get("packaging_type"),
				"qty": row.qty,
				"rate": row.rate,
				"amount": row.amount,
			}
		)

	return {
		"doctype": doctype,
		"name": doc.name,
		"docstatus": doc.docstatus,
		"fields": fields,
		"lines": lines,
		"neighbours": _neighbours(doctype, doc.name),
		"meta": doc_meta(doc),
		"permissions": {
			"write": frappe.has_permission(doctype, "write", doc=doc),
			"submit": frappe.has_permission(doctype, "submit", doc=doc),
			"cancel": frappe.has_permission(doctype, "cancel", doc=doc),
		},
	}


@frappe.whitelist()
def save_trade_document(doctype, data, name=None):
	_validate_doctype(doctype)
	data = parse_json(data, {})
	items = as_list(data.get("items"))
	if not items:
		frappe.throw(_("Add at least one crossborder item"), frappe.ValidationError)

	customer = data.get("customer")
	if not customer:
		frappe.throw(_("Select a customer"), frappe.ValidationError)
	if not frappe.db.exists("Customer", customer):
		frappe.throw(_("Customer {0} does not exist").format(customer), frappe.ValidationError)

	crossborder_supplier = data.get("crossborder_supplier") or None
	if crossborder_supplier and not frappe.db.exists("Crossborder Supplier", crossborder_supplier):
		frappe.throw(
			_("Crossborder Supplier {0} does not exist").format(crossborder_supplier),
			frappe.ValidationError,
		)

	if name:
		doc = frappe.get_doc(doctype, name)
		require_permission(doctype, "write", doc)
		if doc.docstatus != 0:
			frappe.throw(_("Only draft documents can be edited"), frappe.ValidationError)
	else:
		require_permission(doctype, "create")
		doc = frappe.new_doc(doctype)

	company = data.get("company") or doc.get("company") or _default_company()
	if not company:
		frappe.throw(
			_("No company is configured on this site. Create a Company first."),
			frappe.ValidationError,
		)

	transaction_date = data.get("transaction_date") or doc.get("transaction_date") or today()
	doc.company = company
	doc.currency = data.get("currency") or doc.get("currency") or _default_currency(company)
	doc.transaction_date = transaction_date
	doc.ignore_pricing_rule = 1
	if doc.meta.has_field("selling_price_list") and data.get("selling_price_list"):
		doc.selling_price_list = data["selling_price_list"]
	if doc.meta.has_field("tax_id"):
		doc.tax_id = frappe.db.get_value("Customer", customer, "tax_id")
	if data.get("notes") and doc.meta.has_field("terms"):
		doc.terms = data.get("notes")

	if doc.meta.has_field("bank_account"):
		doc.bank_account = data.get("bank_account") or None
	if doc.meta.has_field("crossborder_supplier"):
		doc.crossborder_supplier = crossborder_supplier

	if doctype == "Quotation":
		doc.quotation_to = "Customer"
		doc.party_name = customer
		doc.order_type = data.get("order_type") or "Sales"
		doc.valid_till = data.get("valid_till") or doc.get("valid_till") or add_days(transaction_date, 30)
	else:
		doc.customer = customer
		doc.customer_name = frappe.db.get_value("Customer", customer, "customer_name")
		doc.delivery_date = data.get("delivery_date") or doc.get("delivery_date") or transaction_date
		doc.po_no = data.get("po_no") or doc.get("po_no")

	doc.set("items", [])
	for row in _build_item_rows(doctype, items, customer, crossborder_supplier):
		doc.append("items", row)

	if doc.is_new():
		doc.insert()
	else:
		doc.save()

	_link_crossborder_items(doctype, doc)
	return get_trade_document(doctype, doc.name)


def _build_item_rows(doctype, items, customer, crossborder_supplier=None):
	rows = []
	for payload in items:
		payload = parse_json(payload, {})
		xbi_name = payload.get("crossborder_item") or payload.get("item")
		if xbi_name and not frappe.db.exists("Crossborder Item", xbi_name):
			xbi_name = None
		if not xbi_name:
			if not (payload.get("item_name") or payload.get("description")):
				frappe.throw(_("Every row needs a crossborder item or an item name"))
			xbi_name = create_item_from_trade_row(payload, customer, crossborder_supplier)

		xbi = frappe.get_doc("Crossborder Item", xbi_name)
		rate = payload.get("rate")
		rate = flt(rate) if rate not in (None, "") else flt(xbi.price)
		qty = payload.get("qty")
		qty = flt(qty) if qty not in (None, "") else (flt(xbi.quantity) or 1)

		item_code = _ensure_erpnext_item(xbi)
		row = {
			"item_code": item_code,
			"item_name": payload.get("item_name") or xbi.item_name,
			"description": payload.get("description") or xbi.description or xbi.item_name,
			"qty": qty,
			"rate": rate,
			"uom": frappe.db.get_value("Item", item_code, "stock_uom"),
			"conversion_factor": 1,
		}
		if frappe.get_meta(f"{doctype} Item").has_field("crossborder_item"):
			row["crossborder_item"] = xbi.name
		rows.append(row)
	return rows


def _ensure_erpnext_item(xbi):
	"""Return an ERPNext Item for a Crossborder Item, creating it if needed.

	Quotation/Sales Order rows require an ``item_code``. A non-stock sales item
	is created once per crossborder item and reused from then on.
	"""
	item_code = f"XBI-{xbi.name}"
	if frappe.db.exists("Item", item_code):
		return item_code

	item = frappe.new_doc("Item")
	item.item_code = item_code
	item.item_name = xbi.item_name or xbi.name
	item.item_group = (
		xbi.item_group if frappe.db.exists("Item Group", xbi.item_group) else default_item_group()
	)
	item.stock_uom = _default_uom()
	item.is_stock_item = 0
	item.is_sales_item = 1
	item.is_purchase_item = 0
	item.description = xbi.description or xbi.item_name
	item.flags.ignore_permissions = True
	item.insert()
	return item_code


def _default_uom():
	for candidate in ("Nos", "Unit", "Kg"):
		if frappe.db.exists("UOM", candidate):
			return candidate
	rows = frappe.get_all("UOM", pluck="name", order_by="name asc", limit=1)
	return rows[0] if rows else "Nos"


def _link_crossborder_items(doctype, doc):
	link_field = "quotation" if doctype == "Quotation" else "sales_order"
	meta = frappe.get_meta("Crossborder Item")
	if not meta.has_field(link_field):
		return

	for row in doc.get("items") or []:
		xbi = row.get("crossborder_item")
		if not xbi or not frappe.db.exists("Crossborder Item", xbi):
			continue
		if not frappe.db.get_value("Crossborder Item", xbi, link_field):
			frappe.db.set_value("Crossborder Item", xbi, link_field, doc.name, update_modified=False)


@frappe.whitelist()
def convert_quotation_to_sales_order(quotation):
	"""Create a Sales Order from a Quotation (submitting it first if needed)."""
	from erpnext.selling.doctype.quotation.quotation import make_sales_order

	q = frappe.get_doc("Quotation", quotation)
	require_permission("Quotation", "read", q)
	require_permission("Sales Order", "create")
	if q.docstatus == 2:
		frappe.throw(_("Cancelled quotations cannot be converted"), frappe.ValidationError)

	if q.docstatus == 0:
		require_permission("Quotation", "submit", q)
		q.submit()

	sales_order = make_sales_order(quotation)
	for field in ("crossborder_supplier", "bank_account"):
		if sales_order.meta.has_field(field) and q.meta.has_field(field):
			sales_order.set(field, q.get(field))
	sales_order.insert()
	_link_crossborder_items("Sales Order", sales_order)
	return {
		"doctype": "Sales Order",
		"name": sales_order.name,
		"quotation": quotation,
	}


@frappe.whitelist()
def delete_trade_document(doctype, name):
	_validate_doctype(doctype)
	doc = frappe.get_doc(doctype, name)
	require_permission(doctype, "delete", doc)
	frappe.delete_doc(doctype, name)
	return {"deleted": name}


@frappe.whitelist()
def submit_trade_document(doctype, name):
	_validate_doctype(doctype)
	doc = frappe.get_doc(doctype, name)
	require_permission(doctype, "submit", doc)
	if doc.docstatus != 0:
		frappe.throw(_("Only draft documents can be submitted"), frappe.ValidationError)
	doc.submit()
	return get_trade_document(doctype, name)


@frappe.whitelist()
def cancel_trade_document(doctype, name):
	_validate_doctype(doctype)
	doc = frappe.get_doc(doctype, name)
	require_permission(doctype, "cancel", doc)
	if doc.docstatus != 1:
		frappe.throw(_("Only submitted documents can be cancelled"), frappe.ValidationError)
	doc.cancel()
	return get_trade_document(doctype, name)


@frappe.whitelist()
def search_crossborder_items(search="", status=None, limit=30):
	filters = {}
	if status:
		filters["status"] = status
	or_filters = []
	if search:
		or_filters = [
			["Crossborder Item", "name", "like", f"%{search}%"],
			["Crossborder Item", "item_name", "like", f"%{search}%"],
			["Crossborder Item", "customer_name", "like", f"%{search}%"],
			["Crossborder Item", "weight", "like", f"%{search}%"],
		]
	rows = frappe.get_list(
		"Crossborder Item",
		filters=filters,
		or_filters=or_filters,
		fields=[
			"name",
			"item_name",
			"item_group",
			"status",
			"weight",
			"packaging_type",
			"customer",
			"customer_name",
			"price",
			"quantity",
			"description",
		],
		order_by="modified desc",
		limit_page_length=min(max(cint(limit) or 30, 1), 100),
	)
	for row in rows:
		row["description"] = strip_html(row.get("description") or "")
	return rows


@frappe.whitelist()
def list_open_quotations(search="", limit=30):
	or_filters = []
	if search:
		or_filters = [
			["Quotation", "name", "like", f"%{search}%"],
			["Quotation", "party_name", "like", f"%{search}%"],
			["Quotation", "customer_name", "like", f"%{search}%"],
		]
	return frappe.get_list(
		"Quotation",
		filters={"docstatus": ["<", 2], "status": ["not in", ["Lost", "Cancelled", "Expired"]]},
		or_filters=or_filters,
		fields=[
			"name",
			"party_name",
			"customer_name",
			"transaction_date",
			"valid_till",
			"grand_total",
			"currency",
			"status",
			"docstatus",
		],
		order_by="modified desc",
		limit_page_length=min(max(cint(limit) or 30, 1), 100),
	)


def _neighbours(doctype, name):
	previous = frappe.get_all(
		doctype, filters={"name": ["<", name]}, fields=["name"], order_by="name desc", limit=1
	)
	next_record = frappe.get_all(
		doctype, filters={"name": [">", name]}, fields=["name"], order_by="name asc", limit=1
	)
	return {
		"previous": previous[0]["name"] if previous else None,
		"next": next_record[0]["name"] if next_record else None,
	}
