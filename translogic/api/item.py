"""Crossborder Item API for the TransLogic hub.

The hub renders the same fields as the doctype ("Crossborder Item") but with a
friendlier layout. An item has two independent links: a mandatory Customer and
an optional Crossborder Supplier.
"""

import frappe
from frappe import _
from frappe.utils import cint, flt

from translogic.api.settings import get_all_company_defaults, get_company_defaults
from translogic.api.utils import (
	default_company,
	doc_meta,
	list_records,
	parse_json,
	require_permission,
)

STATUS_OPTIONS = [
	"New",
	"Received",
	"Loading",
	"In Transit",
	"Offloaded",
	"Ready For Collection",
	"Dispatched",
]

ITEM_FIELDS = [
	"naming_series",
	"company",
	"item_name",
	"item_group",
	"weight",
	"packaging_type",
	"customer",
	"customer_name",
	"crossborder_supplier",
	"status",
	"price",
	"quantity",
	"received_at",
	"destination",
	"item_condition",
	"paid",
	"exclude_in_inventory_list",
	"description",
	"qr_code",
	"barcode",
]


@frappe.whitelist()
def get_item_bootstrap(company=None):
	"""Dropdown options for the crossborder item page."""
	meta = frappe.get_meta("Crossborder Item")
	naming_series = meta.get_field("naming_series")
	company = company or default_company()
	return {
		"statuses": STATUS_OPTIONS,
		"conditions": ["New", "Used", "Mixed"],
		"companies": frappe.get_all("Company", pluck="name", order_by="name asc"),
		"company": company,
		"company_defaults": get_all_company_defaults(),
		"defaults": get_company_defaults(company),
		"item_groups": frappe.get_all(
			"Item Group", filters={"is_group": 0}, pluck="name", order_by="name asc"
		),
		"locations": frappe.get_all("Location", pluck="name", order_by="name asc"),
		"naming_series": naming_series.options if naming_series else "ML.#####",
	}


@frappe.whitelist()
def list_items(
	search="",
	status=None,
	customer=None,
	crossborder_supplier=None,
	item_group=None,
	company=None,
	updated_from=None,
	updated_to=None,
	start=0,
	page_length=24,
):
	filters = []
	if company:
		filters.append(["company", "=", company])
	if status:
		filters.append(["status", "=", status])
	if customer:
		filters.append(["customer", "=", customer])
	if crossborder_supplier:
		filters.append(["crossborder_supplier", "=", crossborder_supplier])
	if item_group:
		filters.append(["item_group", "=", item_group])
	if updated_from:
		filters.append(["modified", ">=", updated_from])
	if updated_to:
		filters.append(["modified", "<=", updated_to])

	return list_records(
		"Crossborder Item",
		fields=[
			"item_name",
			"company",
			"item_group",
			"customer",
			"customer_name",
			"crossborder_supplier",
			"status",
			"weight",
			"packaging_type",
			"price",
			"quantity",
			"qr_code",
			"modified",
		],
		search=search,
		search_fields=[
			"name",
			"item_name",
			"customer",
			"customer_name",
			"crossborder_supplier",
			"weight",
			"packaging_type",
		],
		filters=filters,
		start=start,
		page_length=page_length,
	)


@frappe.whitelist()
def get_item(name=None):
	if not name:
		company = default_company()
		defaults = get_company_defaults(company)
		return {
			"name": None,
			"fields": {
				"naming_series": "ML.#####",
				"company": company,
				"item_name": "",
				"item_group": None,
				"weight": "",
				"packaging_type": "",
				"customer": None,
				"crossborder_supplier": None,
				"status": "New",
				"price": 0,
				"quantity": 1,
				"received_at": defaults.get("received_at"),
				"destination": defaults.get("destination"),
				"item_condition": "New",
				"paid": 0,
				"exclude_in_inventory_list": 0,
				"description": "",
				"qr_code": None,
				"barcode": None,
			},
			"neighbours": {"previous": None, "next": None},
			"meta": {},
		}

	require_permission("Crossborder Item")
	doc = frappe.get_doc("Crossborder Item", name)
	return {
		"name": doc.name,
		"fields": {field: doc.get(field) for field in ITEM_FIELDS},
		"neighbours": _neighbours(doc.name),
		"meta": doc_meta(doc),
	}


@frappe.whitelist()
def save_item(data, name=None):
	data = parse_json(data, {})
	doctype = "Crossborder Item"

	if name:
		require_permission(doctype, "write", frappe.get_doc(doctype, name))
		doc = frappe.get_doc(doctype, name)
	else:
		require_permission(doctype, "create")
		doc = frappe.new_doc(doctype)

	if not (data.get("item_name") or doc.get("item_name")):
		frappe.throw(_("Item name is required"), frappe.ValidationError)

	for field in ITEM_FIELDS:
		if field not in data or field in ("naming_series", "qr_code", "barcode", "customer_name"):
			continue
		doc.set(field, data.get(field))

	if not doc.get("naming_series"):
		doc.naming_series = "ML.#####"
	if not doc.get("company"):
		doc.company = default_company()
	defaults = get_company_defaults(doc.get("company"))
	if not doc.get("received_at"):
		doc.received_at = defaults.get("received_at")
	if not doc.get("destination"):
		doc.destination = defaults.get("destination")
	if not doc.get("item_group"):
		doc.item_group = default_item_group()
	if not doc.get("item_condition"):
		doc.item_condition = "New"
	if doc.get("quantity") in (None, ""):
		doc.quantity = 1

	_validate_item_links(doc)

	if doc.is_new():
		doc.insert()
	else:
		doc.save()

	return get_item(doc.name)


def _validate_item_links(doc):
	"""Customer must exist; the Crossborder Supplier link is independent.

	Company and the two locations are enforced by the doctype controller and the
	doctype's mandatory flags.
	"""
	if not doc.get("customer"):
		frappe.throw(_("Customer is required"), frappe.ValidationError)
	if not frappe.db.exists("Customer", doc.get("customer")):
		frappe.throw(_("Customer {0} does not exist").format(doc.get("customer")), frappe.ValidationError)
	doc.customer_name = frappe.db.get_value("Customer", doc.get("customer"), "customer_name") or doc.get(
		"customer"
	)

	supplier = doc.get("crossborder_supplier")
	if supplier and not frappe.db.exists("Crossborder Supplier", supplier):
		frappe.throw(
			_("Crossborder Supplier {0} does not exist").format(supplier),
			frappe.ValidationError,
		)


@frappe.whitelist()
def duplicate_item(name):
	item = get_item(name)
	payload = dict(item["fields"])
	payload["item_name"] = f"{payload.get('item_name') or name} (Copy)"
	payload["qr_code"] = None
	payload["barcode"] = None
	return save_item(payload)


@frappe.whitelist()
def delete_item(name):
	doc = frappe.get_doc("Crossborder Item", name)
	require_permission("Crossborder Item", "delete", doc)
	frappe.delete_doc("Crossborder Item", name)
	return {"deleted": name}


# Sales documents reference an item from their item rows; the same child-table
# links power the doctype's connections dashboard.
RELATED_DOCUMENTS = (
	("Quotation", "Quotation Item", "transaction_date", "/quotation"),
	("Sales Order", "Sales Order Item", "transaction_date", "/sales-order"),
	("Sales Invoice", "Sales Invoice Item", "posting_date", "/sales-invoice"),
	("Delivery Note", "Delivery Note Item", "posting_date", "/app/Delivery Note"),
)


@frappe.whitelist()
def get_item_related(name):
	doc = frappe.get_doc("Crossborder Item", name)
	require_permission("Crossborder Item", "read", doc)
	related = []

	for doctype, child_doctype, date_field, route in RELATED_DOCUMENTS:
		if not frappe.get_meta(child_doctype).has_field("crossborder_item"):
			continue
		parents = frappe.get_all(
			child_doctype,
			filters={
				"crossborder_item": name,
				"parenttype": doctype,
				"docstatus": ("<", 2),
			},
			pluck="parent",
			distinct=True,
		)
		if not parents:
			continue

		rows = frappe.get_all(
			doctype,
			filters={"name": ("in", sorted(set(parents)))},
			fields=["name", date_field, "grand_total", "currency", "status"],
			order_by="modified desc",
		)
		for row in rows:
			related.append(
				{
					"doctype": doctype,
					"name": row.name,
					"transaction_date": row.get(date_field),
					"grand_total": row.grand_total,
					"currency": row.currency,
					"status": row.status,
					"route": route,
				}
			)

	return related


def _neighbours(name):
	previous = frappe.get_all(
		"Crossborder Item",
		filters={"name": ["<", name]},
		fields=["name"],
		order_by="name desc",
		limit=1,
	)
	next_record = frappe.get_all(
		"Crossborder Item",
		filters={"name": [">", name]},
		fields=["name"],
		order_by="name asc",
		limit=1,
	)
	return {
		"previous": previous[0]["name"] if previous else None,
		"next": next_record[0]["name"] if next_record else None,
	}


def create_item_from_trade_row(row, customer, crossborder_supplier=None, company=None):
	"""Create a Crossborder Item from an inline trade-document row."""
	row = parse_json(row, {})
	company = company or row.get("company") or default_company()
	defaults = get_company_defaults(company)

	item = frappe.new_doc("Crossborder Item")
	item.naming_series = "ML.#####"
	item.company = company
	item.item_name = row.get("item_name") or row.get("description") or _("Unnamed item")
	item.item_group = row.get("item_group") or default_item_group()
	item.weight = row.get("weight")
	item.packaging_type = row.get("packaging_type")
	item.quantity = flt(row.get("qty") or row.get("quantity")) or 1
	item.price = flt(row.get("rate") or row.get("price"))
	item.status = row.get("status") or "New"
	item.item_condition = row.get("item_condition") or "New"
	item.description = row.get("description")
	item.received_at = row.get("received_at") or defaults.get("received_at")
	item.destination = row.get("destination") or defaults.get("destination")
	item.paid = cint(row.get("paid"))

	item.customer = customer
	item.customer_name = frappe.db.get_value("Customer", customer, "customer_name") or customer
	item.crossborder_supplier = crossborder_supplier

	item.insert()
	return item.name


def erpnext_item_for(xbi, company=None):
	"""Return the ERPNext Item used to bill a Crossborder Item.

	TransLogic Settings pins one Item per company, so every parcel is billed
	through the same line item. Sites without that mapping fall back to a
	non-stock Item created once per Crossborder Item (``XBI-<name>``).
	"""
	item_code = get_company_defaults(company or xbi.get("company")).get("default_item")
	if item_code and frappe.db.exists("Item", item_code):
		return item_code

	item_code = f"XBI-{xbi.name}"
	if frappe.db.exists("Item", item_code):
		return item_code

	item = frappe.new_doc("Item")
	item.item_code = item_code
	item.item_name = xbi.item_name or xbi.name
	item.item_group = (
		xbi.item_group if frappe.db.exists("Item Group", xbi.item_group) else default_item_group()
	)
	item.stock_uom = default_uom()
	item.is_stock_item = 0
	item.is_sales_item = 1
	item.is_purchase_item = 0
	item.description = xbi.description or xbi.item_name
	item.flags.ignore_permissions = True
	item.insert()
	return item_code


def default_uom():
	for candidate in ("Nos", "Unit", "Kg"):
		if frappe.db.exists("UOM", candidate):
			return candidate
	rows = frappe.get_all("UOM", pluck="name", order_by="name asc", limit=1)
	return rows[0] if rows else "Nos"


def default_item_group():
	for candidate in ("Services", "Products", "Consumable"):
		if frappe.db.exists("Item Group", candidate):
			return candidate
	rows = frappe.get_all("Item Group", filters={"is_group": 0}, pluck="name", limit=1)
	return rows[0] if rows else None
