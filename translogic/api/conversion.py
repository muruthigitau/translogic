"""Document-to-document conversion for the TransLogic hub.

The hub drives one linear sales chain — Quotation -> Sales Order ->
Sales Invoice / Delivery Note — and lets the user review (and adjust quantities,
rates, dates) *before* the next document is written. Item mapping, taxes and
addresses are delegated to ERPNext's own ``make_*`` mappers so accounting stays
consistent.
"""

import frappe
from frappe import _
from frappe.utils import cint, flt, getdate, strip_html, today

from translogic.api.crossborder import (
	assert_no_duplicates,
	assert_not_reused,
	get_item_names,
)
from translogic.api.utils import as_list, parse_json, require_permission

# target row field that points back at the source row
SOURCE_ROW_FIELDS = {
	("Quotation", "Sales Order"): "quotation_item",
	("Sales Order", "Sales Invoice"): "so_detail",
	("Sales Order", "Delivery Note"): "so_detail",
	("Sales Invoice", "Delivery Note"): "si_detail",
}

# header fields the user may adjust while converting
EDITABLE_FIELDS = {
	("Quotation", "Sales Order"): ("transaction_date", "delivery_date", "po_no"),
	("Sales Order", "Sales Invoice"): ("posting_date", "due_date", "po_no"),
	("Sales Order", "Delivery Note"): ("posting_date", "po_no"),
	("Sales Invoice", "Delivery Note"): ("posting_date",),
}

DATE_FIELDS = ("transaction_date", "delivery_date", "posting_date", "due_date")

# carried over unchanged from the source document
CARRY_FIELDS = ("company", "crossborder_supplier", "bank_account")


def _build_target(source_doctype, source_name, target_doctype):
	"""Return ``(source_doc, target_doc)`` using ERPNext's own mapper."""
	key = (source_doctype, target_doctype)
	if key not in SOURCE_ROW_FIELDS:
		frappe.throw(
			_("{0} cannot be converted to {1}").format(_(source_doctype), _(target_doctype)),
			frappe.ValidationError,
		)

	source = frappe.get_doc(source_doctype, source_name)
	if key == ("Quotation", "Sales Order"):
		from erpnext.selling.doctype.quotation.quotation import make_sales_order

		target = make_sales_order(source_name)
	elif key == ("Sales Order", "Sales Invoice"):
		from erpnext.selling.doctype.sales_order.sales_order import make_sales_invoice

		target = make_sales_invoice(source_name)
	elif key == ("Sales Order", "Delivery Note"):
		from erpnext.selling.doctype.sales_order.sales_order import make_delivery_note

		target = make_delivery_note(source_name)
	else:
		from erpnext.accounts.doctype.sales_invoice.sales_invoice import make_delivery_note

		target = make_delivery_note(source_name)

	_apply_crossborder_items(source, target, SOURCE_ROW_FIELDS[key])
	_apply_defaults(target)
	return source, target


def _apply_defaults(target):
	"""Fill the dates ERPNext's mappers leave empty (delivery/posting/due)."""
	base_date = target.get("transaction_date") or getdate(today())
	defaults = {
		"transaction_date": base_date,
		"posting_date": base_date,
		"delivery_date": base_date,
		"due_date": target.get("posting_date") or base_date,
	}
	for field, value in defaults.items():
		if target.meta.has_field(field) and not target.get(field):
			target.set(field, value)


def _apply_crossborder_items(source, target, source_row_field):
	if not frappe.get_meta(target.doctype + " Item").has_field("crossborder_item"):
		return

	items = {row.name: row.get("crossborder_item") for row in source.get("items") or []}
	for row in target.get("items") or []:
		item = items.get(row.get(source_row_field))
		if item:
			row.crossborder_item = item


def _apply_header_edits(source, target, target_doctype, data):
	for field in EDITABLE_FIELDS[(source.doctype, target_doctype)]:
		value = data.get(field)
		if value in (None, ""):
			continue
		target.set(field, getdate(value) if field in DATE_FIELDS else value)

	for field in CARRY_FIELDS:
		if target.meta.has_field(field) and source.meta.has_field(field):
			target.set(field, source.get(field))


def _apply_line_edits(target, lines):
	"""Apply per-row qty / rate / description changes coming from the dialog."""
	if not lines:
		return

	rows = {row.idx: row for row in target.get("items") or []}
	for payload in lines:
		payload = parse_json(payload, {})
		row = rows.get(cint(payload.get("idx")))
		if not row:
			continue

		if payload.get("qty") is not None:
			qty = flt(payload.get("qty"))
			if qty < 0:
				frappe.throw(_("Row #{0}: quantity cannot be negative").format(row.idx))
			row.qty = qty
		if payload.get("rate") is not None:
			rate = flt(payload.get("rate"))
			if rate < 0:
				frappe.throw(_("Row #{0}: rate cannot be negative").format(row.idx))
			row.rate = rate
		if payload.get("description") is not None:
			row.description = payload.get("description")

	if all(not flt(row.get("qty")) for row in target.get("items") or []):
		frappe.throw(_("At least one row must have a quantity"), frappe.ValidationError)


def _serialize(source, target, source_row_field):
	lines = []
	for row in target.get("items") or []:
		lines.append(
			{
				"idx": row.idx,
				"item_code": row.get("item_code"),
				"item_name": row.get("item_name"),
				"description": strip_html(row.get("description") or ""),
				"qty": flt(row.get("qty")),
				"rate": flt(row.get("rate")),
				"amount": flt(row.get("amount")),
				"uom": row.get("uom"),
				"crossborder_item": row.get("crossborder_item"),
				"source_row": row.get(source_row_field),
			}
		)

	return {
		"source_doctype": source.doctype,
		"source_name": source.name,
		"doctype": target.doctype,
		"fields": {
			"customer": target.get("customer") or target.get("party_name"),
			"customer_name": target.get("customer_name"),
			"company": target.get("company"),
			"currency": target.get("currency"),
			"transaction_date": target.get("transaction_date"),
			"delivery_date": target.get("delivery_date"),
			"posting_date": target.get("posting_date") or target.get("transaction_date"),
			"due_date": target.get("due_date"),
			"po_no": target.get("po_no"),
			"crossborder_supplier": target.get("crossborder_supplier"),
		},
		"editable_fields": list(EDITABLE_FIELDS[(source.doctype, target.doctype)]),
		"lines": lines,
		"totals": {
			"total": flt(target.get("total")),
			"grand_total": flt(target.get("grand_total")),
			"currency": target.get("currency"),
		},
	}


def _get_source(source_doctype, source_name):
	source = frappe.get_doc(source_doctype, source_name)
	require_permission(source_doctype, "read", source)
	return source


def _assert_convertible(source, submit_source=0):
	if source.docstatus == 2:
		frappe.throw(_("Cancelled documents cannot be converted"), frappe.ValidationError)
	if source.docstatus == 1:
		return
	# Only a Quotation may be submitted as part of converting it; orders and
	# invoices must be submitted deliberately.
	if source.doctype != "Quotation" or not cint(submit_source):
		frappe.throw(
			_("Submit {0} {1} before converting it").format(_(source.doctype), frappe.bold(source.name)),
			frappe.ValidationError,
		)


@frappe.whitelist()
def preview_conversion(source_doctype, source_name, target_doctype):
	"""Build the next document in memory so the user can review it first."""
	require_permission(target_doctype, "create")
	source = _get_source(source_doctype, source_name)
	# A draft Quotation will be submitted on create, so allow previewing it.
	_assert_convertible(source, 1 if source_doctype == "Quotation" else 0)

	source, target = _build_target(source_doctype, source_name, target_doctype)
	if not target.get("items"):
		frappe.throw(
			_("Nothing left to convert on {0} {1}").format(_(source_doctype), frappe.bold(source_name)),
			frappe.ValidationError,
		)

	return _serialize(source, target, SOURCE_ROW_FIELDS[(source_doctype, target_doctype)])


@frappe.whitelist()
def create_conversion(source_doctype, source_name, target_doctype, data=None, submit_source=0):
	"""Create the next document, applying the edits made in the preview."""
	require_permission(target_doctype, "create")
	data = parse_json(data, {})

	source = _get_source(source_doctype, source_name)
	_assert_convertible(source, submit_source)
	if source.docstatus == 0:
		require_permission(source_doctype, "submit", source)
		source.submit()

	source, target = _build_target(source_doctype, source_name, target_doctype)
	if not target.get("items"):
		frappe.throw(
			_("Nothing left to convert on {0} {1}").format(_(source_doctype), frappe.bold(source_name)),
			frappe.ValidationError,
		)

	_apply_header_edits(source, target, target_doctype, data)
	_apply_line_edits(target, as_list(data.get("items")))

	# Fail early with a readable message instead of a raw link error.
	item_names = get_item_names(target)
	assert_no_duplicates(item_names)
	assert_not_reused(target_doctype, item_names)

	target.insert()
	return {
		"doctype": target.doctype,
		"name": target.name,
		"source_doctype": source_doctype,
		"source_name": source.name,
	}
