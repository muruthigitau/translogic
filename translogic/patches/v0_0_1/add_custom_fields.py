"""Custom fields that let the standard ERPNext documents speak TransLogic.

* ``crossborder_supplier`` links a Quotation / Sales Order back to the
  Crossborder Supplier behind the goods (independent of the Customer).
* ``crossborder_item`` keeps the source Crossborder Item on each trade line.
* ``bank_account`` captures the account printed on simplified quotations/orders.
"""

from frappe.custom.doctype.custom_field.custom_field import create_custom_fields

CUSTOM_FIELDS = {
	"Quotation": [
		{
			"fieldname": "crossborder_supplier",
			"label": "Crossborder Supplier",
			"fieldtype": "Link",
			"options": "Crossborder Supplier",
			"insert_after": "party_name",
			"read_only": 1,
			"no_copy": 1,
		},
		{
			"fieldname": "bank_account",
			"label": "Bank Account",
			"fieldtype": "Link",
			"options": "Bank Account",
			"insert_after": "currency",
		},
	],
	"Sales Order": [
		{
			"fieldname": "crossborder_supplier",
			"label": "Crossborder Supplier",
			"fieldtype": "Link",
			"options": "Crossborder Supplier",
			"insert_after": "customer",
			"read_only": 1,
			"no_copy": 1,
		},
		{
			"fieldname": "bank_account",
			"label": "Bank Account",
			"fieldtype": "Link",
			"options": "Bank Account",
			"insert_after": "currency",
		},
	],
	"Quotation Item": [
		{
			"fieldname": "crossborder_item",
			"label": "Crossborder Item",
			"fieldtype": "Link",
			"options": "Crossborder Item",
			"insert_after": "item_code",
			"read_only": 1,
			"in_list_view": 1,
		}
	],
	"Sales Order Item": [
		{
			"fieldname": "crossborder_item",
			"label": "Crossborder Item",
			"fieldtype": "Link",
			"options": "Crossborder Item",
			"insert_after": "item_code",
			"read_only": 1,
			"in_list_view": 1,
		}
	],
}


def execute():
	create_custom_fields(CUSTOM_FIELDS, ignore_validate=True)
