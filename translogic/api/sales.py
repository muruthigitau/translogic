"""Sales Invoice helpers for the TransLogic hub.

Invoices normally arrive through a conversion (Sales Order or Quotation), so the
hub page mostly needs to read, lightly edit a draft, and drive the status
actions that lead to a Delivery Note or a Payment Entry.
"""

import frappe
from frappe import _
from frappe.utils import flt

from translogic.api.utils import as_list, doc_meta, parse_json, require_permission

INVOICE_FIELDS = (
	"customer",
	"customer_name",
	"company",
	"currency",
	"posting_date",
	"due_date",
	"po_no",
	"grand_total",
	"rounded_total",
	"outstanding_amount",
	"paid_amount",
	"total_taxes_and_charges",
	"conversion_rate",
	"status",
	"docstatus",
	"remarks",
)

EDITABLE_FIELDS = ("posting_date", "due_date", "po_no", "remarks")


def _validate_postable(doc):
	if doc.docstatus != 0:
		frappe.throw(_("Only draft invoices can be edited"), frappe.ValidationError)
	if doc.is_return:
		frappe.throw(_("Credit notes must be edited in the desk"), frappe.ValidationError)


def _get_invoice(name, ptype="read"):
	doc = frappe.get_doc("Sales Invoice", name)
	require_permission("Sales Invoice", ptype, doc)
	return doc


def _delivery_notes(invoice):
	parents = frappe.get_all(
		"Delivery Note Item",
		filters={
			"against_sales_invoice": invoice,
			"parenttype": "Delivery Note",
			"docstatus": ("<", 2),
		},
		pluck="parent",
		distinct=True,
	)
	return sorted(set(parents))


def _payment_entries(invoice):
	parents = frappe.get_all(
		"Payment Entry Reference",
		filters={
			"reference_doctype": "Sales Invoice",
			"reference_name": invoice,
			"docstatus": ("<", 2),
		},
		pluck="parent",
		distinct=True,
	)
	return sorted(set(parents))


def _serialize(doc):
	fields = {field: doc.get(field) for field in INVOICE_FIELDS}
	lines = []
	for row in doc.get("items") or []:
		lines.append(
			{
				"row_name": row.name,
				"item_code": row.item_code,
				"item_name": row.item_name,
				"description": row.get("description") or "",
				"qty": row.qty,
				"rate": row.rate,
				"amount": row.amount,
				"uom": row.get("uom"),
				"crossborder_item": row.get("crossborder_item"),
				"sales_order": row.get("sales_order"),
			}
		)

	return {
		"doctype": doc.doctype,
		"name": doc.name,
		"docstatus": doc.docstatus,
		"fields": fields,
		"lines": lines,
		"links": {
			"sales_orders": sorted(
				{row.get("sales_order") for row in doc.get("items") or [] if row.get("sales_order")}
			),
			"delivery_notes": _delivery_notes(doc.name),
			"payment_entries": _payment_entries(doc.name),
		},
		"permissions": {
			"write": frappe.has_permission("Sales Invoice", "write", doc=doc),
			"submit": frappe.has_permission("Sales Invoice", "submit", doc=doc),
			"cancel": frappe.has_permission("Sales Invoice", "cancel", doc=doc),
			"delete": frappe.has_permission("Sales Invoice", "delete", doc=doc),
		},
		"meta": doc_meta(doc),
	}


@frappe.whitelist()
def get_sales_invoice(name):
	return _serialize(_get_invoice(name))


@frappe.whitelist()
def save_sales_invoice(name, data):
	"""Light edits on a draft invoice: dates, reference and item qty/rate."""
	doc = _get_invoice(name, "write")
	_validate_postable(doc)
	data = parse_json(data, {})

	for field in EDITABLE_FIELDS:
		if field in data:
			doc.set(field, data.get(field) or None)

	rows = {row.name: row for row in doc.get("items") or []}
	for payload in as_list(data.get("items")):
		payload = parse_json(payload, {})
		row = rows.get(payload.get("row_name"))
		if not row:
			continue
		if payload.get("qty") is not None:
			row.qty = max(flt(payload.get("qty")), 0)
		if payload.get("rate") is not None:
			row.rate = max(flt(payload.get("rate")), 0)
		if payload.get("description") is not None:
			row.description = payload.get("description")

	doc.save()
	return _serialize(doc)


@frappe.whitelist()
def submit_sales_invoice(name):
	doc = _get_invoice(name, "submit")
	if doc.docstatus != 0:
		frappe.throw(_("Only draft invoices can be submitted"), frappe.ValidationError)
	doc.submit()
	return _serialize(doc)


@frappe.whitelist()
def cancel_sales_invoice(name):
	doc = _get_invoice(name, "cancel")
	if doc.docstatus != 1:
		frappe.throw(_("Only submitted invoices can be cancelled"), frappe.ValidationError)
	doc.cancel()
	return _serialize(doc)


@frappe.whitelist()
def delete_sales_invoice(name):
	doc = _get_invoice(name, "delete")
	if doc.docstatus != 0:
		frappe.throw(_("Cancel the invoice before deleting it"), frappe.ValidationError)
	frappe.delete_doc("Sales Invoice", name)
	return {"deleted": name}
