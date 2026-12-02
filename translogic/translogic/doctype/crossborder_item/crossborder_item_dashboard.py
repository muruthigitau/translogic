"""Frappe connections for a Crossborder Item.

Sales documents reference an item through their item rows
(``Quotation Item.crossborder_item``, ``Sales Order Item``, ``Sales Invoice
Item``, ``Delivery Note Item``), so the dashboard relies on Frappe's child-table
link detection instead of denormalised link fields on the item itself.
"""

from frappe import _


def get_data():
	return {
		"fieldname": "crossborder_item",
		"transactions": [
			{
				"label": _("Sales"),
				"items": ["Quotation", "Sales Order", "Sales Invoice", "Delivery Note"],
			},
		],
	}
