"""Guard against selling the same Crossborder Item twice.

A Crossborder Item is one physical parcel. It may travel down a single sales
chain (Quotation -> Sales Order -> Sales Invoice / Delivery Note), but no second
chain may claim it. The checks below run on every save of a trade document
(``doc_events`` in hooks.py) so the rule holds for the desk, the hub and any API
client alike.
"""

import frappe
from frappe import _

# Child table that keeps the source Crossborder Item on each trade line.
ITEM_CHILD_DOCTYPES = {
	"Quotation": "Quotation Item",
	"Sales Order": "Sales Order Item",
	"Sales Invoice": "Sales Invoice Item",
	"Delivery Note": "Delivery Note Item",
}

# Document types an item may already sit on when a document of the given type
# is saved. Anything else means the item would be sold twice.
ALLOWED_PREDECESSORS = {
	"Quotation": (),
	"Sales Order": ("Quotation",),
	"Sales Invoice": ("Quotation", "Sales Order"),
	"Delivery Note": ("Quotation", "Sales Order", "Sales Invoice"),
}


def get_item_names(doc):
	"""Return the Crossborder Items referenced by a document's item rows."""
	return [row.get("crossborder_item") for row in doc.get("items") or [] if row.get("crossborder_item")]


def get_linked_documents(names, exclude=None):
	"""Return ``{item: [(doctype, document), ...]}`` for live trade documents.

	Cancelled documents are ignored: a cancelled invoice frees its items again.
	"""
	links = {}
	names = [name for name in names if name]
	if not names:
		return links

	for doctype, child in ITEM_CHILD_DOCTYPES.items():
		if not frappe.get_meta(child).has_field("crossborder_item"):
			continue
		rows = frappe.get_all(
			child,
			filters={
				"crossborder_item": ("in", names),
				"docstatus": ("<", 2),
				"parenttype": doctype,
			},
			fields=["parent", "crossborder_item"],
			limit_page_length=0,
		)
		for row in rows:
			links.setdefault(row.crossborder_item, []).append((doctype, row.parent))

	if exclude:
		for name, entries in links.items():
			links[name] = [entry for entry in entries if entry != exclude]

	return {name: entries for name, entries in links.items() if entries}


def get_used_names(names=None):
	"""Return ``{item: [(doctype, document), ...]}`` for already-linked items."""
	return get_linked_documents(names or [])


def assert_no_duplicates(item_names):
	seen = set()
	for name in item_names:
		if name in seen:
			frappe.throw(
				_("Crossborder Item {0} appears more than once in this document").format(frappe.bold(name)),
				frappe.ValidationError,
			)
		seen.add(name)


def assert_not_reused(doctype, item_names, exclude=None):
	"""Throw if any item already belongs to another live sales document."""
	allowed = ALLOWED_PREDECESSORS.get(doctype, ())
	links = get_linked_documents(item_names, exclude=exclude)

	for name in item_names:
		entries = links.get(name) or []
		seen_types = set()
		for linked_doctype, linked_name in entries:
			if linked_doctype == doctype or linked_doctype not in allowed:
				frappe.throw(
					_(
						"Crossborder Item {0} is already used on {1} {2}. An item can only be sold once."
					).format(frappe.bold(name), _(linked_doctype), frappe.bold(linked_name)),
					frappe.ValidationError,
				)
			if linked_doctype in seen_types:
				frappe.throw(
					_(
						"Crossborder Item {0} is linked to more than one {1}. Cancel one of them first."
					).format(frappe.bold(name), _(linked_doctype)),
					frappe.ValidationError,
				)
			seen_types.add(linked_doctype)


def assert_company_match(doc):
	"""Items may only be billed on a document of their own company."""
	company = doc.get("company")
	item_names = get_item_names(doc)
	if not company or not item_names:
		return

	rows = frappe.get_all(
		"Crossborder Item",
		filters={"name": ("in", item_names)},
		fields=["name", "company"],
	)
	for row in rows:
		if row.company and row.company != company:
			frappe.throw(
				_("Crossborder Item {0} belongs to company {1}, not {2}").format(
					frappe.bold(row.name), frappe.bold(row.company), frappe.bold(company)
				),
				frappe.ValidationError,
			)


def validate_crossborder_items(doc, method=None):
	"""``validate`` hook for Quotation / Sales Order / Sales Invoice / Delivery Note."""
	if doc.docstatus == 2:
		return

	child = ITEM_CHILD_DOCTYPES.get(doc.doctype)
	if not child or not frappe.get_meta(child).has_field("crossborder_item"):
		return

	item_names = get_item_names(doc)
	if not item_names:
		return

	assert_no_duplicates(item_names)
	assert_not_reused(
		doc.doctype,
		item_names,
		exclude=(doc.doctype, doc.name) if doc.name else None,
	)
	assert_company_match(doc)
