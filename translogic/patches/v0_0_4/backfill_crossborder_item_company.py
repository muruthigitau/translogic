"""Give existing crossborder items a company.

``company`` became mandatory on Crossborder Item. Items created before that
have no company (or no locations), so they would fail validation the next time
anyone touched them. Backfill the default company and the per-company location
defaults where nothing is set.
"""

import frappe

from translogic.api.settings import get_company_defaults
from translogic.api.utils import default_company


def execute():
	company = default_company()
	if not company:
		return

	defaults = get_company_defaults(company)
	items = frappe.get_all(
		"Crossborder Item",
		fields=["name", "company", "received_at", "destination"],
		limit_page_length=0,
	)

	for item in items:
		values = {}
		if not item.company:
			values["company"] = company
		if not item.received_at and defaults.get("received_at"):
			values["received_at"] = defaults["received_at"]
		if not item.destination and defaults.get("destination"):
			values["destination"] = defaults["destination"]
		if values:
			frappe.db.set_value("Crossborder Item", item.name, values, update_modified=False)
