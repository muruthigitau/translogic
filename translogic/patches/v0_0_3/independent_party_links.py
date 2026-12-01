"""Make Crossborder Supplier an independent link on every trade document.

Customer stays mandatory and is always a real ERPNext Customer. The
Crossborder Supplier is a separate, optional link — never an alternative
"customer type". This patch also removes the mutually-exclusive fields and the
Customer/Supplier mirrors that the first iteration introduced.
"""

import frappe
from frappe.custom.doctype.custom_field.custom_field import create_custom_fields

CUSTOM_FIELDS = {
	"Sales Invoice": [
		{
			"fieldname": "crossborder_supplier",
			"label": "Crossborder Supplier",
			"fieldtype": "Link",
			"options": "Crossborder Supplier",
			"insert_after": "customer",
		}
	],
	"Delivery Note": [
		{
			"fieldname": "crossborder_supplier",
			"label": "Crossborder Supplier",
			"fieldtype": "Link",
			"options": "Crossborder Supplier",
			"insert_after": "customer",
		}
	],
}

OBSOLETE_FIELDS = (
	"Supplier-crossborder_supplier",
	"Customer-crossborder_supplier",
	"Quotation-supplier",
	"Sales Order-supplier",
)


def execute():
	create_custom_fields(CUSTOM_FIELDS, ignore_validate=True)

	for name in OBSOLETE_FIELDS:
		if frappe.db.exists("Custom Field", name):
			frappe.delete_doc("Custom Field", name, force=True, ignore_permissions=True)

	# Preserve any Crossborder Supplier captured as a generic "supplier".
	if frappe.db.has_column("Crossborder Item", "supplier") and frappe.db.has_column(
		"Crossborder Item", "crossborder_supplier"
	):
		frappe.db.sql(
			"""update `tabCrossborder Item`
			set crossborder_supplier = supplier
			where ifnull(supplier_type, '') = 'Crossborder Supplier'
			and ifnull(crossborder_supplier, '') = ''"""
		)
