"""Per-company defaults kept on TransLogic Settings.

A Crossborder Item belongs to a company and needs a receiving location and a
destination. Admins pin those per company here, together with the ERPNext Item
that stands in for the company's crossborder items on sales documents — one
billing line item instead of a new Item per parcel.
"""

import frappe

from translogic.api.utils import default_company

SETTINGS_DOCTYPE = "TransLogic Settings"
ITEM_TABLE = "crossborder_item_defaults"
LOCATION_TABLE = "location_defaults"


@frappe.whitelist()
def get_company_context():
	"""Companies the session user may pick between, plus the current default."""
	return {
		"company": default_company(),
		"companies": frappe.get_all("Company", pluck="name", order_by="name asc"),
	}


def get_settings():
	return frappe.get_cached_doc(SETTINGS_DOCTYPE)


def _company_rows(settings, table):
	"""Return child rows of ``table``, tolerating a site that has not migrated yet."""
	return settings.get(table) or []


def get_company_defaults(company=None):
	"""Defaults for ``company``: ``default_item``, ``received_at``, ``destination``."""
	defaults = {"default_item": None, "received_at": None, "destination": None}
	if not company:
		return defaults

	settings = get_settings()
	for row in _company_rows(settings, ITEM_TABLE):
		if row.get("company") == company and row.get("default_item"):
			defaults["default_item"] = row.get("default_item")
			break
	for row in _company_rows(settings, LOCATION_TABLE):
		if row.get("company") == company:
			defaults["received_at"] = row.get("received_at")
			defaults["destination"] = row.get("destination")
			break
	return defaults


def get_all_company_defaults():
	"""``{company: defaults}`` so the hub can switch company client-side."""
	settings = get_settings()
	companies = {
		row.get("company")
		for table in (ITEM_TABLE, LOCATION_TABLE)
		for row in _company_rows(settings, table)
		if row.get("company")
	}
	return {company: get_company_defaults(company) for company in sorted(companies)}
