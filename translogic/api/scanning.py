"""Turn a scanned QR code / barcode into a Crossborder Item.

Scanners (hardware keyboards and phone cameras) send whatever the label encodes:
a bare item name, or a tracking URL with the item name somewhere inside it. The
Crossborder Item naming series is the source of truth for what a valid code looks
like, so the pattern is derived from it instead of being hard-coded.
"""

import re
from urllib.parse import unquote

import frappe
from frappe import _

FALLBACK_PATTERN = r"[A-Za-z]{2,4}\d{3,}"


def series_patterns():
	"""Regexes matching a Crossborder Item name (one per naming series)."""
	meta = frappe.get_meta("Crossborder Item")
	field = meta.get_field("naming_series")
	series = (field.options if field and field.options else "ML.#####").split("\n")

	patterns = []
	for row in series:
		row = row.strip()
		hashes = row.count("#")
		if not hashes:
			continue
		prefix = re.split(r"[#.]", row)[0]
		if not prefix:
			continue
		patterns.append(rf"{re.escape(prefix)}\d{{{hashes}}}")

	return patterns or [FALLBACK_PATTERN]


def extract_item_code(raw):
	"""Return the item name embedded in ``raw``, or None when nothing matches."""
	text = unquote(str(raw or "")).strip()
	if not text:
		return None

	for pattern in series_patterns():
		match = re.search(pattern, text, re.IGNORECASE)
		if match:
			return match.group(0).upper()

	# Fall back to a path segment (e.g. https://track/ML00012?src=qr).
	candidate = text.split("?")[0].rstrip("/").split("/")[-1].strip()
	if candidate and frappe.db.exists("Crossborder Item", candidate):
		return candidate
	return None


def resolve_item(raw):
	"""Return ``(item_doc, code)`` for a scanned value or raise a readable error."""
	code = extract_item_code(raw)
	if not code:
		frappe.throw(
			_('Unrecognised code "{0}". A crossborder item code looks like ML00012.').format(
				frappe.bold(str(raw or "")[:60])
			),
			frappe.ValidationError,
		)
	if not frappe.db.exists("Crossborder Item", code):
		frappe.throw(
			_("Crossborder Item {0} was not found.").format(frappe.bold(code)),
			frappe.ValidationError,
		)
	return frappe.get_doc("Crossborder Item", code), code
