"""Carry the source Crossborder Item onto invoice and delivery note rows.

``crossborder_item`` already lives on Quotation / Sales Order items. Sales
Invoices and Delivery Notes need the same column so the "an item can only be
sold once" check can see them.
"""

from frappe.custom.doctype.custom_field.custom_field import create_custom_fields

CUSTOM_FIELDS = {
	"Sales Invoice Item": [
		{
			"fieldname": "crossborder_item",
			"label": "Crossborder Item",
			"fieldtype": "Link",
			"options": "Crossborder Item",
			"insert_after": "item_code",
			"read_only": 1,
			"no_copy": 1,
			"in_list_view": 1,
		}
	],
	"Delivery Note Item": [
		{
			"fieldname": "crossborder_item",
			"label": "Crossborder Item",
			"fieldtype": "Link",
			"options": "Crossborder Item",
			"insert_after": "item_code",
			"read_only": 1,
			"no_copy": 1,
			"in_list_view": 1,
		}
	],
}


def execute():
	create_custom_fields(CUSTOM_FIELDS, ignore_validate=True)
