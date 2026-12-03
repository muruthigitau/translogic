"""Communication centre: e-mail, SMS and WhatsApp in one place.

E-mail and SMS use Frappe's own configuration (Email Account / Email Template and
SMS Settings). WhatsApp is delegated to the **WABA Suite** app: this module only
decides who gets what and with which template, then creates a ``WhatsApp Message``
— WABA Suite's own ``after_insert`` hook performs the actual send.

Contact resolution always prefers the party's **primary contact**, then the party
record itself, then any linked contact that carries the channel address.
"""

import json

import frappe
from frappe import _
from frappe.utils import cint, validate_email_address

from translogic.api.utils import require_permission

WHATSAPP_MESSAGE = "WhatsApp Message"
WHATSAPP_TEMPLATE = "WhatsApp Templates"
WHATSAPP_ACCOUNT = "WhatsApp Account"

# doctype -> (display field, primary contact field, group filter field)
PARTY_SOURCES = {
	"Customer": ("customer_name", "customer_primary_contact", "customer_group"),
	"Crossborder Supplier": ("supplier_name", "supplier_primary_contact", "supplier_group"),
}

ITEM_PARTY_FIELDS = (("customer", "Customer"), ("crossborder_supplier", "Crossborder Supplier"))

# group filter field -> doctype holding the options
PARTY_GROUP_DOCTYPE = {"Customer": "Customer Group", "Crossborder Supplier": "Supplier Group"}

CHANNELS = ("email", "sms", "whatsapp")


def _settings():
	return frappe.get_cached_doc("TransLogic Settings")


def whatsapp_account_name():
	"""Configured account: communication centre → notifications → first active."""
	settings = _settings()
	for field in ("whatsapp_account", "notification_whatsapp_account"):
		account = settings.get(field)
		if account and frappe.db.exists(WHATSAPP_ACCOUNT, account):
			return account
	return frappe.db.get_value(WHATSAPP_ACCOUNT, {"status": "Active"}, "name") or frappe.db.get_value(
		WHATSAPP_ACCOUNT, {}, "name"
	)


def whatsapp_available():
	"""(bool, reason) — WABA Suite installed, switched on and with an account."""
	if not frappe.db.exists("DocType", WHATSAPP_MESSAGE):
		return False, _("WABA Suite is not installed on this site.")
	if not cint(_settings().get("enable_whatsapp")):
		return False, _("WhatsApp is switched off in TransLogic Settings.")
	if not whatsapp_account_name():
		return False, _("Set a WhatsApp Account in TransLogic Settings.")
	return True, None


def sms_available():
	"""(bool, reason) — an SMS gateway is configured or a send hook is registered."""
	if frappe.get_hooks("send_sms"):
		return True, None
	if frappe.db.exists("DocType", "SMS Settings"):
		if frappe.db.get_single_value("SMS Settings", "sms_gateway_url"):
			return True, None
	return False, _("Configure SMS Settings with a gateway URL.")


def email_available():
	"""(bool, reason) — an outgoing Email Account exists."""
	if frappe.db.exists("Email Account", {"enable_outgoing": 1}):
		return True, None
	return False, _("Add an outgoing Email Account.")


@frappe.whitelist()
def get_communication_bootstrap():
	"""Channels, templates and filters for the communication centre."""
	require_permission("Customer", "read")

	channels = {}
	for channel, checker in (
		("email", email_available),
		("sms", sms_available),
		("whatsapp", whatsapp_available),
	):
		enabled, reason = checker()
		channels[channel] = {"enabled": enabled, "reason": reason}

	channels["whatsapp"]["account"] = whatsapp_account_name()

	whatsapp_templates = []
	if channels["whatsapp"]["enabled"]:
		whatsapp_templates = frappe.get_all(
			WHATSAPP_TEMPLATE,
			fields=["name", "template_name", "language", "category", "header_type"],
			order_by="modified desc",
			limit=200,
		)
		for template in whatsapp_templates:
			template["variables"] = frappe.get_all(
				"WhatsApp Template Variable",
				filters={"parent": template["name"], "parenttype": WHATSAPP_TEMPLATE},
				fields=["source_type", "field_name", "static_value", "type", "index"],
				order_by="idx asc",
			)

	return {
		"channels": channels,
		"email_templates": frappe.get_all(
			"Email Template", fields=["name", "subject"], order_by="modified desc", limit=200
		),
		"whatsapp_templates": whatsapp_templates,
		"party_sources": [
			{
				"doctype": doctype,
				"label": doctype,
				"display_field": config[0],
				"group_field": config[2],
				"groups": frappe.get_all(
					PARTY_GROUP_DOCTYPE[doctype],
					pluck="name",
					limit=200,
				),
			}
			for doctype, config in PARTY_SOURCES.items()
		],
		"companies": frappe.get_all("Company", pluck="name", order_by="name asc"),
	}


def _whatsapp_preview(**kwargs):
	"""WABA Suite's own preview/send pipeline (variables, print format, PDF)."""
	method = "waba_suite.api.template_preview.preview_template"
	if not hasattr(frappe, "get_attr"):
		return None
	try:
		return frappe.get_attr(method)(**kwargs)
	except AttributeError:
		frappe.throw(_("WABA Suite template preview is not available"), frappe.ValidationError)


@frappe.whitelist()
def get_whatsapp_context(doctype, name, template):
	"""Resolved template variables + attachment options for one document."""
	require_permission(doctype, "read")
	available, reason = whatsapp_available()
	if not available:
		frappe.throw(reason, frappe.ValidationError)
	if not template:
		frappe.throw(_("Select a WhatsApp template"), frappe.ValidationError)

	context = (
		_whatsapp_preview(
			template=template,
			reference_doctype=doctype,
			reference_name=name,
			whatsapp_account=whatsapp_account_name(),
		)
		or {}
	)

	if context.get("header_type") == "DOCUMENT":
		context["print_formats"] = frappe.get_all(
			"Print Format",
			filters={"doc_type": doctype, "disabled": 0},
			pluck="name",
			order_by="name asc",
			limit=100,
		)
		context["default_print_format"] = (
			frappe.db.get_value("DocType", doctype, "default_print_format") or "Standard"
		)
		context["letterhead"] = frappe.db.get_value("Letter Head", {"is_default": 1}, "name")

	return context


def _contact_row(contact_name):
	if not contact_name:
		return {}
	return (
		frappe.db.get_value(
			"Contact",
			contact_name,
			["name", "full_name", "email_id", "mobile_no", "phone"],
			as_dict=True,
		)
		or {}
	)


def _linked_contact(doctype, name):
	"""First linked Contact that actually carries an address."""
	links = frappe.get_all(
		"Dynamic Link",
		filters={"link_doctype": doctype, "link_name": name, "parenttype": "Contact"},
		pluck="parent",
		limit=5,
	)
	for contact in links:
		row = _contact_row(contact)
		if row.get("email_id") or row.get("mobile_no") or row.get("phone"):
			return row
	return {}


def _contact_has_address(contact):
	return bool(contact.get("email_id") or contact.get("mobile_no") or contact.get("phone"))


def resolve_party(doctype, name):
	"""Primary contact details for one party.

	Order: primary contact → the party record itself → any linked contact.
	"""
	config = PARTY_SOURCES.get(doctype)
	if not config or not name:
		return None

	display_field, primary_field = config[0], config[1]
	party = frappe.db.get_value(
		doctype,
		name,
		["name", display_field, "email_id", "mobile_no", primary_field],
		as_dict=True,
	)
	if not party:
		return None

	result = {
		"party": party.name,
		"doctype": doctype,
		"display": party.get(display_field) or party.name,
		"email": (party.get("email_id") or "").strip(),
		"mobile": (party.get("mobile_no") or "").strip(),
		"contact": None,
		"contact_name": party.get(display_field) or party.name,
		"source": "party",
	}

	contact = _contact_row(party.get(primary_field))
	if not _contact_has_address(contact):
		contact = _linked_contact(doctype, party.name)

	if contact:
		result.update(
			{
				"email": (contact.get("email_id") or result["email"]).strip(),
				"mobile": (contact.get("mobile_no") or contact.get("phone") or result["mobile"]).strip(),
				"contact": contact.get("name"),
				"contact_name": contact.get("full_name") or result["contact_name"],
				"source": "primary" if contact.get("name") == party.get(primary_field) else "linked",
			}
		)

	return result


def _bulk_resolve(doctype, names):
	"""Resolve many parties with two queries instead of one per party."""
	config = PARTY_SOURCES.get(doctype)
	names = [name for name in names or [] if name]
	if not config or not names:
		return []

	display_field, primary_field = config[0], config[1]
	filters = {"name": ("in", names)}
	if frappe.get_meta(doctype).has_field("disabled"):
		filters["disabled"] = 0

	parties = frappe.get_all(
		doctype,
		filters=filters,
		fields=["name", display_field, "email_id", "mobile_no", primary_field],
		limit_page_length=0,
	)
	if not parties:
		return []

	contact_names = [row.get(primary_field) for row in parties if row.get(primary_field)]
	contacts = {}
	if contact_names:
		for row in frappe.get_all(
			"Contact",
			filters={"name": ("in", contact_names)},
			fields=["name", "full_name", "email_id", "mobile_no", "phone"],
			limit_page_length=0,
		):
			contacts[row.name] = row

	resolved = []
	for party in parties:
		contact = contacts.get(party.get(primary_field)) or {}
		email = contact.get("email_id") or party.get("email_id") or ""
		mobile = contact.get("mobile_no") or contact.get("phone") or party.get("mobile_no") or ""
		resolved.append(
			{
				"party": party.name,
				"doctype": doctype,
				"display": party.get(display_field) or party.name,
				"email": (email or "").strip(),
				"mobile": (mobile or "").strip(),
				"contact": contact.get("name"),
				"contact_name": contact.get("full_name") or party.get(display_field) or party.name,
				"source": "primary" if contact else "party",
			}
		)
	return resolved


def _as_list(value):
	if isinstance(value, (list, tuple)):
		return list(value)
	if isinstance(value, str):
		try:
			parsed = json.loads(value)
		except ValueError:
			return [part.strip() for part in value.split(",") if part.strip()]
		return parsed if isinstance(parsed, list) else []
	return []


@frappe.whitelist()
def list_recipients(
	party_type="Customer", search="", group=None, has_email=0, has_phone=0, limit=50, start=0
):
	"""Filterable party list with the resolved primary contact details."""
	require_permission(party_type, "read")
	config = PARTY_SOURCES.get(party_type)
	if not config:
		frappe.throw(_("Unsupported party type {0}").format(party_type), frappe.ValidationError)

	display_field, _primary_field, group_field = config
	filters = {}
	if frappe.get_meta(party_type).has_field("disabled"):
		filters["disabled"] = 0
	if group:
		filters[group_field] = group

	or_filters = None
	search = (search or "").strip()
	if search:
		term = "%{0}%".format(search)
		or_filters = [
			[party_type, "name", "like", term],
			[party_type, display_field, "like", term],
			[party_type, "email_id", "like", term],
			[party_type, "mobile_no", "like", term],
		]

	names = frappe.get_all(
		party_type,
		filters=filters,
		or_filters=or_filters,
		pluck="name",
		order_by="modified desc",
		limit=500,
	)
	rows = _bulk_resolve(party_type, names)
	if cint(has_email):
		rows = [row for row in rows if row["email"]]
	if cint(has_phone):
		rows = [row for row in rows if row["mobile"]]

	start = max(cint(start), 0)
	limit = min(cint(limit) or 50, 200)
	return {
		"rows": rows[start : start + limit],
		"total": len(rows),
		"truncated": len(names) >= 500,
	}


# doc types that carry a customer / supplier on the header
DOC_PARTY_FIELDS = {
	"Quotation": (("party_name", "Customer"), ("crossborder_supplier", "Crossborder Supplier")),
	"Sales Order": (("customer", "Customer"), ("crossborder_supplier", "Crossborder Supplier")),
	"Sales Invoice": (("customer", "Customer"), ("crossborder_supplier", "Crossborder Supplier")),
	"Delivery Note": (("customer", "Customer"), ("crossborder_supplier", "Crossborder Supplier")),
	"Payment Entry": (("party", "Customer"),),
}


def _document_parties(doctype, name):
	"""``[(party_doctype, party_name), ...]`` behind one document."""
	if doctype in PARTY_SOURCES:
		return [(doctype, name)]

	pairs = []
	if doctype == "Crossborder Item":
		row = frappe.db.get_value(doctype, name, ["customer", "crossborder_supplier"], as_dict=True) or {}
		pairs += [(party_doctype, row.get(field)) for field, party_doctype in ITEM_PARTY_FIELDS]
		return pairs

	if doctype == "Crossborder":
		items = frappe.get_all(
			"Crossborder Item Detail",
			filters={"parent": name, "parenttype": "Crossborder"},
			pluck="item",
			limit_page_length=0,
		)
		if items:
			for row in frappe.get_all(
				"Crossborder Item",
				filters={"name": ("in", items)},
				fields=["customer", "crossborder_supplier"],
				limit_page_length=0,
			):
				pairs += [("Customer", row.customer), ("Crossborder Supplier", row.crossborder_supplier)]
		return pairs

	fields = DOC_PARTY_FIELDS.get(doctype, ())
	if fields:
		row = frappe.db.get_value(doctype, name, [field for field, _dt in fields], as_dict=True) or {}
		pairs += [(party_doctype, row.get(field)) for field, party_doctype in fields]
	return pairs


@frappe.whitelist()
def get_document_recipients(doctype, name):
	"""Recipients for a document: its parties, or every party on a journey."""
	require_permission(doctype, "read")

	seen = set()
	recipients = []
	for party_doctype, party in _document_parties(doctype, name):
		if not party or (party_doctype, party) in seen:
			continue
		seen.add((party_doctype, party))
		resolved = resolve_party(party_doctype, party)
		if resolved:
			recipients.append(resolved)

	return {"doctype": doctype, "name": name, "recipients": recipients}


def _create_whatsapp_message(
	template,
	number,
	body_values=None,
	reference_doctype=None,
	reference_name=None,
	account=None,
	attach=None,
):
	"""Create an outgoing template message; WABA Suite's hook delivers it."""
	payload = {
		"doctype": WHATSAPP_MESSAGE,
		"type": "Outgoing",
		"message_type": "Template",
		"use_template": 1,
		"content_type": "text",
		"status": "Queued",
		"to": number,
		"whatsapp_account": account or whatsapp_account_name(),
		"template": template,
		"message": frappe.as_json(
			{"template_name": template, "body_values": body_values or [], "header": {}, "buttons": []}
		),
		"reference_doctype": reference_doctype,
		"reference_name": reference_name,
	}
	if attach:
		payload["attach"] = attach
	message = frappe.get_doc(payload)
	message.flags.ignore_permissions = True
	message.insert()
	return message.name


def send_whatsapp_template(
	template, number, body_values=None, reference_doctype=None, reference_name=None, account=None
):
	"""Hook-friendly helper: send one template message, never raise.

	Crossborder hooks use this so every WhatsApp message travels through WABA
	Suite instead of hand-rolled API calls.
	"""
	if not template or not number:
		return None
	available, reason = whatsapp_available()
	if not available:
		frappe.log_error(title="WhatsApp skipped", message="{0} → {1}".format(reason, number))
		return None
	try:
		return _create_whatsapp_message(
			template, number, body_values, reference_doctype, reference_name, account
		)
	except Exception as error:
		frappe.log_error(
			title="WhatsApp send failed", message="{0} → {1}: {2}".format(template, number, error)
		)
		return None


def _whatsapp_values(template_values, recipient, reference_name=None):
	values = []
	for value in template_values or []:
		text = str(value or "")
		text = text.replace("{party}", recipient.get("display") or "")
		text = text.replace("{contact}", recipient.get("contact_name") or "")
		text = text.replace("{doc}", reference_name or "")
		values.append(text or "-")
	return values


def _result(channel, sent, skipped):
	return {
		"channel": channel,
		"sent_count": len(sent),
		"skipped_count": len(skipped),
		"sent": sent[:50],
		"skipped": skipped[:50],
	}


def _send_email(resolved, subject, message, email_template, reference_doctype, reference_name):
	enabled, reason = email_available()
	if not enabled:
		frappe.throw(reason, frappe.ValidationError)
	if not email_template and not (message or "").strip():
		frappe.throw(_("Write a message or pick an e-mail template"), frappe.ValidationError)
	if email_template and not frappe.db.exists("Email Template", email_template):
		frappe.throw(_("E-mail template not found"), frappe.ValidationError)

	subject = (subject or "").strip() or _("Message from {0}").format(frappe.local.site)
	sent, skipped = [], []
	for row in resolved:
		if not row["email"] or not validate_email_address(row["email"]):
			skipped.append({**row, "reason": _("No e-mail address on the primary contact")})
			continue
		try:
			args = {
				"party_name": row["display"],
				"contact_name": row["contact_name"],
				"reference": reference_name or "",
				"message": message or "",
			}
			payload = {
				"recipients": [row["email"]],
				"subject": subject,
				"reference_doctype": reference_doctype,
				"reference_name": reference_name,
			}
			if email_template:
				frappe.sendmail(template=email_template, args=args, **payload)
			else:
				frappe.sendmail(message=message, **payload)
			sent.append(row)
		except Exception as error:
			skipped.append({**row, "reason": str(error)})
	return _result("email", sent, skipped)


def _send_sms(resolved, message):
	enabled, reason = sms_available()
	if not enabled:
		frappe.throw(reason, frappe.ValidationError)
	if not (message or "").strip():
		frappe.throw(_("Write the SMS text"), frappe.ValidationError)

	from frappe.core.doctype.sms_settings.sms_settings import send_sms

	sent, skipped = [], []
	for row in resolved:
		if not row["mobile"]:
			skipped.append({**row, "reason": _("No phone number on the primary contact")})
			continue
		try:
			send_sms(receiver_list=[row["mobile"]], msg=message, success_msg=False)
			sent.append(row)
		except Exception as error:
			skipped.append({**row, "reason": str(error)})
	return _result("sms", sent, skipped)


def _template_overrides(template_values, recipient, reference_name=None):
	"""``{index: value}`` overrides for WABA Suite's variable resolution."""
	overrides = {}
	for position, entry in enumerate(template_values or [], start=1):
		if isinstance(entry, dict):
			index = entry.get("index") or position
			value = entry.get("value")
		else:
			index, value = position, entry
		text = str(value or "")
		text = text.replace("{party}", recipient.get("display") or "")
		text = text.replace("{contact}", recipient.get("contact_name") or "")
		text = text.replace("{doc}", reference_name or "")
		if text.strip():
			overrides[str(index)] = text
	return overrides


def _send_whatsapp(
	resolved,
	template,
	template_values,
	reference_doctype,
	reference_name,
	print_format=None,
	letterhead=None,
	attachment_url=None,
):
	available, reason = whatsapp_available()
	if not available:
		frappe.throw(reason, frappe.ValidationError)
	if not template or not frappe.db.exists(WHATSAPP_TEMPLATE, template):
		frappe.throw(_("Select a WhatsApp template"), frappe.ValidationError)

	account = whatsapp_account_name()
	document_context = bool(reference_doctype and reference_name)
	sent, skipped = [], []
	for row in resolved:
		if not row["mobile"]:
			skipped.append({**row, "reason": _("No phone number on the primary contact")})
			continue
		try:
			if document_context:
				# Same pipeline as the desk dialog: doc-field variables, the chosen
				# print format and the generated PDF/document attachment.
				response = _whatsapp_preview(
					template=template,
					reference_doctype=reference_doctype,
					reference_name=reference_name,
					whatsapp_account=account,
					print_format=print_format or None,
					letterhead=letterhead or None,
					attachment_url=attachment_url or None,
					send=1,
					to=row["mobile"],
					variable_overrides=json.dumps(_template_overrides(template_values, row, reference_name)),
				)
				sent.append({**row, "message": (response or {}).get("message_id")})
			else:
				message_name = _create_whatsapp_message(
					template,
					row["mobile"],
					_whatsapp_values(template_values, row, reference_name),
					reference_doctype,
					reference_name,
					account,
					attach=attachment_url or None,
				)
				sent.append({**row, "message": message_name})
		except Exception as error:
			skipped.append({**row, "reason": str(error)})
	return _result("whatsapp", sent, skipped)


def _selection(party_type, parties):
	"""Resolve a selection that may mix customer and supplier rows."""
	by_type = {}
	for entry in _as_list(parties):
		if isinstance(entry, dict):
			doctype = entry.get("doctype") or party_type
			name = entry.get("name") or entry.get("party")
		else:
			doctype, name = party_type, entry
		if not name:
			continue
		by_type.setdefault(doctype, []).append(name)

	resolved = []
	for doctype, names in by_type.items():
		require_permission(doctype, "read")
		resolved.extend(_bulk_resolve(doctype, names))
	return resolved


@frappe.whitelist(methods=["POST"])
def send_communication(
	channel,
	party_type,
	parties,
	message=None,
	subject=None,
	email_template=None,
	whatsapp_template=None,
	template_values=None,
	reference_doctype=None,
	reference_name=None,
	print_format=None,
	letterhead=None,
	attachment_url=None,
):
	"""Send one channel to the selected parties (bulk) with a per-recipient report."""
	channel = (channel or "").lower()
	if channel not in CHANNELS:
		frappe.throw(_("Unsupported channel {0}").format(channel), frappe.ValidationError)

	resolved = _selection(party_type, parties)
	if not resolved:
		frappe.throw(_("Select at least one recipient"), frappe.ValidationError)

	if channel == "email":
		result = _send_email(resolved, subject, message, email_template, reference_doctype, reference_name)
	elif channel == "sms":
		result = _send_sms(resolved, message)
	else:
		result = _send_whatsapp(
			resolved,
			whatsapp_template,
			_as_list(template_values),
			reference_doctype,
			reference_name,
			print_format=print_format,
			letterhead=letterhead,
			attachment_url=attachment_url,
		)

	result["party_type"] = party_type
	result["total"] = len(resolved)
	return result
