"""Shared helpers for the TransLogic custom API layer.

The React hub talks to a small, purpose-built API instead of the raw desk
endpoints. Keeping argument parsing, permission checks and list filtering in
one place avoids every endpoint re-implementing (and mis-implementing) them.
"""

import json

import frappe
from frappe.utils import cint

# Fields that always exist on every doctype and are safe to select/order by.
BASE_FIELDS = {"name", "creation", "modified", "owner", "modified_by", "docstatus", "idx"}


def parse_json(value, default=None):
	"""Return ``value`` as a Python object, decoding JSON strings.

	Frappe sends nested payloads (``data``, ``items``, ``contacts`` ...) as JSON
	strings over form-encoded requests, and as real objects over JSON requests.
	Both cases must work.
	"""
	if value is None or value == "":
		return default
	if isinstance(value, str):
		try:
			return json.loads(value)
		except ValueError:
			frappe.throw(frappe._("Invalid JSON payload"), frappe.ValidationError)
	return value


def as_list(value):
	"""Return ``value`` as a list (decoding JSON strings when needed)."""
	parsed = parse_json(value, [])
	if isinstance(parsed, (list, tuple)):
		return list(parsed)
	if isinstance(parsed, dict):
		return [parsed]
	return []


def doc_meta(doc):
	"""Small audit block used by the detail sidebar."""
	if not doc or not getattr(doc, "name", None):
		return {}
	return {
		"owner": doc.owner,
		"creation": doc.creation,
		"modified": doc.modified,
		"modified_by": doc.modified_by,
	}


def require_permission(doctype, ptype="read", doc=None):
	"""Raise ``PermissionError`` unless the session user may act on ``doctype``."""
	if not frappe.has_permission(doctype, ptype, doc=doc):
		frappe.throw(
			frappe._("You do not have permission to {0} {1}").format(ptype, doctype),
			frappe.PermissionError,
		)


def _safe_order_by(meta, order_by):
	"""Validate a ``field direction`` string against the doctype meta."""
	order_by = (order_by or "").strip() or "modified desc"
	parts = order_by.split()
	field = parts[0].strip("`")
	direction = "desc" if len(parts) > 1 and parts[1].lower() == "desc" else "asc"
	valid = BASE_FIELDS | {df.fieldname for df in meta.fields}
	if field not in valid:
		field, direction = "modified", "desc"
	return f"`tab{meta.name}`.`{field}` {direction}"


def _valid_fields(meta, fields, default=("name",)):
	"""Intersect requested fields with the doctype meta to block bad SQL."""
	valid = BASE_FIELDS | {df.fieldname for df in meta.fields}
	selected = [field for field in (fields or default) if field in valid]
	if not selected:
		selected = list(default)
	if "name" not in selected:
		selected.insert(0, "name")
	return selected


def list_records(
	doctype,
	fields=None,
	search="",
	search_fields=None,
	filters=None,
	start=0,
	page_length=25,
	order_by="modified desc",
):
	"""Permission-aware list helper used by every custom list page."""
	require_permission(doctype)
	meta = frappe.get_meta(doctype)
	selected = _valid_fields(meta, fields)

	raw_filters = parse_json(filters, {})
	filters = raw_filters if isinstance(raw_filters, (dict, list)) else {}

	or_filters = []
	search = (search or "").strip()
	if search:
		candidates = _valid_fields(meta, search_fields or ["name"], default=("name",))
		or_filters = [[doctype, field, "like", f"%{search}%"] for field in candidates]

	start = max(cint(start), 0)
	page_length = min(max(cint(page_length) or 25, 1), 200)

	rows = frappe.get_list(
		doctype,
		fields=selected,
		filters=filters,
		or_filters=or_filters,
		start=start,
		page_length=page_length,
		order_by=_safe_order_by(meta, order_by),
	)
	all_names = frappe.get_list(
		doctype,
		fields=["name"],
		filters=filters,
		or_filters=or_filters,
		limit_page_length=0,
	)
	return {"data": rows, "total": len(all_names), "start": start, "page_length": page_length}


def get_link_options(doctype, search="", limit=100, filters=None):
	"""Return ``name`` values for a Link field (currencies, groups, ...)."""
	require_permission(doctype)
	meta = frappe.get_meta(doctype)
	query_filters = parse_json(filters, {}) or {}
	if search and meta.get_field("name"):
		query_filters["name"] = ["like", f"%{search}%"]
	rows = frappe.get_all(
		doctype,
		filters=query_filters,
		fields=["name"],
		order_by="name asc",
		limit=min(max(cint(limit) or 100, 1), 500),
	)
	return [row.name for row in rows]


def default_company():
	"""Working company: session default (``company``), legacy key, then global."""
	return (
		frappe.defaults.get_user_default("company")
		or frappe.defaults.get_user_default("Company")
		or frappe.defaults.get_global_default("company")
		or frappe.db.get_value("Company", {}, "name")
	)


def default_currency(company=None):
	"""Company currency, falling back to the global default."""
	if company:
		currency = frappe.db.get_value("Company", company, "default_currency")
		if currency:
			return currency
	return frappe.defaults.get_global_default("currency")
