"""Customer / Crossborder Supplier API for the TransLogic hub.

Both party types share one shape: a name, tax id, currency, a primary contact
and a primary address plus any number of additional contacts and addresses.
Contacts and Addresses are attached through Frappe's ``Dynamic Link`` child
table, which is doctype-agnostic, so the same helpers work for both parties.
"""

import frappe
from frappe import _
from frappe.contacts.doctype.address.address import get_address_display
from frappe.utils import cint

from translogic.api.utils import as_list, doc_meta, list_records, parse_json, require_permission

PARTY_CONFIG = {
	"Customer": {
		"doctype": "Customer",
		"name_field": "customer_name",
		"type_field": "customer_type",
		"group_field": "customer_group",
		"contact_field": "customer_primary_contact",
		"address_field": "customer_primary_address",
		"group_doctype": "Customer Group",
		"default_type": "Company",
		"route": "/customer",
	},
	"Crossborder Supplier": {
		"doctype": "Crossborder Supplier",
		"name_field": "supplier_name",
		"type_field": "supplier_type",
		"group_field": "supplier_group",
		"contact_field": "supplier_primary_contact",
		"address_field": "supplier_primary_address",
		"group_doctype": "Supplier Group",
		"default_type": "Company",
		"route": "/crossborder-supplier",
	},
}


def get_config(party_type):
	if party_type not in PARTY_CONFIG:
		frappe.throw(_("Unsupported party type: {0}").format(party_type), frappe.ValidationError)
	return PARTY_CONFIG[party_type]


# ---------------------------------------------------------------------------
# Defaults
# ---------------------------------------------------------------------------


def _leaf_options(doctype):
	filters = {"is_group": 0} if frappe.get_meta(doctype).has_field("is_group") else {}
	return frappe.get_all(doctype, filters=filters, pluck="name", order_by="name asc")


def _default_group(cfg):
	options = _leaf_options(cfg["group_doctype"])
	return options[0] if options else None


def _default_territory():
	options = _leaf_options("Territory")
	return options[0] if options else None


def _default_country():
	return (
		frappe.defaults.get_global_default("country")
		or frappe.db.get_value("Company", {}, "country")
		or ("Kenya" if frappe.db.exists("Country", "Kenya") else None)
	)


def _default_currency():
	return frappe.defaults.get_global_default("currency") or frappe.db.get_value(
		"Company", {}, "default_currency"
	)


# ---------------------------------------------------------------------------
# Read
# ---------------------------------------------------------------------------


@frappe.whitelist()
def get_party_bootstrap():
	"""Options needed by the party form (groups, currencies, countries)."""
	return {
		"customer_groups": _leaf_options("Customer Group"),
		"supplier_groups": _leaf_options("Supplier Group"),
		"customer_types": ["Company", "Individual", "Partnership"],
		"currencies": frappe.get_all("Currency", filters={"enabled": 1}, pluck="name", order_by="name asc"),
		"countries": frappe.get_all("Country", pluck="name", order_by="name asc"),
		"territories": _leaf_options("Territory"),
		"address_types": ["Billing", "Shipping", "Office", "Personal", "Other"],
		"defaults": {
			"customer_group": _default_group(PARTY_CONFIG["Customer"]),
			"supplier_group": _default_group(PARTY_CONFIG["Crossborder Supplier"]),
			"territory": _default_territory(),
			"country": _default_country(),
			"currency": _default_currency(),
		},
	}


@frappe.whitelist()
def list_parties(party_type, search="", type=None, group=None, disabled=None, start=0, page_length=25):
	cfg = get_config(party_type)
	filters = []
	if type:
		filters.append([cfg["type_field"], "=", type])
	if group:
		filters.append([cfg["group_field"], "=", group])
	if disabled not in (None, ""):
		filters.append(["disabled", "=", cint(disabled)])

	return list_records(
		cfg["doctype"],
		fields=[
			cfg["name_field"],
			cfg["type_field"],
			cfg["group_field"],
			"tax_id",
			"mobile_no",
			"email_id",
			"default_currency",
			"image",
			"disabled",
			"modified",
		],
		search=search,
		search_fields=["name", cfg["name_field"], "tax_id", "mobile_no", "email_id"],
		filters=filters,
		start=start,
		page_length=page_length,
	)


@frappe.whitelist()
def get_party(party_type, name=None):
	cfg = get_config(party_type)
	doctype = cfg["doctype"]

	if not name:
		return {
			"party_type": party_type,
			"doctype": doctype,
			"name": None,
			"fields": {
				"party_name": "",
				"type": cfg["default_type"],
				"group": _default_group(cfg),
				"tax_id": "",
				"currency": _default_currency() or "",
				"website": "",
				"image": "",
				"mobile_no": "",
				"email_id": "",
				"disabled": 0,
				"territory": _default_territory() or "",
				"country": _default_country() or "",
			},
			"contacts": [],
			"addresses": [],
			"neighbours": {"previous": None, "next": None},
			"meta": {},
		}

	doc = frappe.get_doc(doctype, name)
	require_permission(doctype, "read", doc)

	return {
		"party_type": party_type,
		"doctype": doctype,
		"name": doc.name,
		"fields": {
			"party_name": doc.get(cfg["name_field"]),
			"type": doc.get(cfg["type_field"]),
			"group": doc.get(cfg["group_field"]),
			"tax_id": doc.get("tax_id"),
			"currency": doc.get("default_currency"),
			"website": doc.get("website"),
			"image": doc.get("image"),
			"mobile_no": doc.get("mobile_no"),
			"email_id": doc.get("email_id"),
			"disabled": cint(doc.get("disabled")),
			"territory": doc.get("territory"),
			"country": _party_country(doc, cfg),
		},
		"contacts": _party_contacts(cfg, doc),
		"addresses": _party_addresses(cfg, doc),
		"neighbours": _neighbours(doctype, doc.name),
		"meta": doc_meta(doc),
	}


def _party_country(doc, cfg):
	primary_address = doc.get(cfg["address_field"])
	if primary_address:
		country = frappe.db.get_value("Address", primary_address, "country")
		if country:
			return country
	return _default_country()


def _linked_parents(child_doctype, party_type, name):
	return frappe.get_all(
		"Dynamic Link",
		filters={
			"parenttype": child_doctype,
			"link_doctype": party_type,
			"link_name": name,
		},
		pluck="parent",
		distinct=True,
	)


def _child_lookup(child_doctype, value_field, parents, extra_filters=None):
	"""Map ``parent -> first child value`` in a single query."""
	filters = {"parent": ["in", parents]}
	if extra_filters:
		filters.update(extra_filters)
	rows = frappe.get_all(child_doctype, filters=filters, fields=["parent", value_field])
	return {row["parent"]: row.get(value_field) for row in rows}


def _party_contacts(cfg, doc):
	parents = _linked_parents("Contact", cfg["doctype"], doc.name)
	if not parents:
		return []

	rows = frappe.get_all(
		"Contact",
		filters={"name": ["in", parents]},
		fields=["name", "first_name", "last_name", "designation", "email_id", "mobile_no"],
		order_by="creation asc",
	)
	emails = _child_lookup("Contact Email", "email_id", parents, {"is_primary": 1}) or (
		_child_lookup("Contact Email", "email_id", parents)
	)
	phones = _child_lookup("Contact Phone", "phone", parents, {"is_primary_mobile_no": 1}) or (
		_child_lookup("Contact Phone", "phone", parents)
	)
	primary = doc.get(cfg["contact_field"])

	for row in rows:
		row["full_name"] = " ".join(part for part in (row.get("first_name"), row.get("last_name")) if part)
		row["email"] = row.get("email_id") or emails.get(row["name"])
		row["mobile"] = row.get("mobile_no") or phones.get(row["name"])
		row["is_primary"] = 1 if row["name"] == primary else 0
	return rows


def _party_addresses(cfg, doc):
	parents = _linked_parents("Address", cfg["doctype"], doc.name)
	if not parents:
		return []

	rows = frappe.get_all(
		"Address",
		filters={"name": ["in", parents]},
		fields=[
			"name",
			"address_title",
			"address_type",
			"address_line1",
			"address_line2",
			"city",
			"state",
			"pincode",
			"country",
			"phone",
			"email_id",
			"is_shipping_address",
		],
		order_by="creation asc",
	)
	primary = doc.get(cfg["address_field"])
	for row in rows:
		row["display"] = get_address_display(row.name)
		row["is_primary"] = 1 if row["name"] == primary else 0
		row["is_shipping"] = cint(row.pop("is_shipping_address", 0))
	return rows


def _neighbours(doctype, name):
	previous = frappe.get_all(
		doctype, filters={"name": ["<", name]}, fields=["name"], order_by="name desc", limit=1
	)
	next_record = frappe.get_all(
		doctype, filters={"name": [">", name]}, fields=["name"], order_by="name asc", limit=1
	)
	return {
		"previous": previous[0]["name"] if previous else None,
		"next": next_record[0]["name"] if next_record else None,
	}


# ---------------------------------------------------------------------------
# Write
# ---------------------------------------------------------------------------


@frappe.whitelist()
def save_party(party_type, data, name=None):
	"""Create/update a party together with its contacts and addresses."""
	data = parse_json(data, {})
	cfg = get_config(party_type)
	doctype = cfg["doctype"]

	if name:
		doc = frappe.get_doc(doctype, name)
		require_permission(doctype, "write", doc)
	else:
		doc = frappe.new_doc(doctype)
		require_permission(doctype, "create")

	party_name = (data.get("party_name") or data.get(cfg["name_field"]) or "").strip()
	if party_name:
		doc.set(cfg["name_field"], party_name)
	if not doc.get(cfg["name_field"]):
		frappe.throw(_("{0} name is required").format(party_type), frappe.ValidationError)

	doc.set(cfg["type_field"], data.get("type") or doc.get(cfg["type_field"]) or cfg["default_type"])
	doc.set(cfg["group_field"], data.get("group") or doc.get(cfg["group_field"]) or _default_group(cfg))
	doc.tax_id = data.get("tax_id") or None
	doc.default_currency = data.get("currency") or doc.get("default_currency") or _default_currency()
	if doc.meta.has_field("website"):
		doc.website = data.get("website") or None
	if data.get("image") is not None:
		doc.image = data.get("image") or None
	if doc.meta.has_field("disabled"):
		doc.disabled = cint(data.get("disabled"))
	if party_type == "Customer":
		doc.territory = data.get("territory") or doc.get("territory") or _default_territory()

	if doc.is_new():
		doc.insert()
	else:
		doc.save()

	contacts = as_list(data.get("contacts"))
	addresses = as_list(data.get("addresses"))

	saved_contacts = [_upsert_contact(cfg, doc.name, row) for row in contacts]
	saved_addresses = [_upsert_address(cfg, doc.name, row) for row in addresses]

	primary_contact = _first_primary(saved_contacts, contacts)
	primary_address = _first_primary(saved_addresses, addresses)
	primary_contact = primary_contact or doc.get(cfg["contact_field"])
	primary_address = primary_address or doc.get(cfg["address_field"])
	if not primary_contact and saved_contacts:
		primary_contact = saved_contacts[0]["name"]
	if not primary_address and saved_addresses:
		primary_address = saved_addresses[0]["name"]

	_apply_primary(party_type, doc.name, contact=primary_contact, address=primary_address)
	return get_party(party_type, doc.name)


def _first_primary(saved_rows, payloads):
	for saved, payload in zip(saved_rows, payloads, strict=False):
		if cint((payload or {}).get("is_primary")):
			return saved["name"]
	return None


def _upsert_contact(cfg, party_name, contact):
	contact = parse_json(contact, {})
	contact_name = contact.get("name")
	if contact_name:
		if not frappe.db.exists("Contact", contact_name):
			frappe.throw(_("Contact {0} no longer exists").format(contact_name))
		if not _is_linked("Contact", contact_name, cfg["doctype"], party_name):
			frappe.throw(_("Contact {0} does not belong to this record").format(contact_name))
		doc = frappe.get_doc("Contact", contact_name)
	else:
		doc = frappe.new_doc("Contact")

	full_name = (contact.get("full_name") or "").strip() or (party_name or "").strip()
	first_name = (contact.get("first_name") or full_name.split(" ")[0] or "").strip()
	last_name = (contact.get("last_name") or " ".join(full_name.split(" ")[1:]) or "").strip()
	if not first_name:
		frappe.throw(_("A contact needs at least a first name"), frappe.ValidationError)

	doc.first_name = first_name
	doc.last_name = last_name or None
	doc.designation = contact.get("designation") or None
	doc.is_primary_contact = cint(contact.get("is_primary"))

	email = (contact.get("email") or "").strip()
	mobile = (contact.get("mobile") or "").strip()
	if not email and not mobile:
		frappe.throw(
			_("Each contact needs an email address or a mobile number"),
			frappe.ValidationError,
		)
	doc.email_ids = []
	if email:
		doc.append("email_ids", {"email_id": email, "is_primary": 1})
	doc.phone_nos = []
	if mobile:
		doc.append("phone_nos", {"phone": mobile, "is_primary_mobile_no": 1, "is_primary_phone": 1})
	if email:
		doc.email_id = email
	if mobile:
		doc.mobile_no = mobile

	if not any(link.link_doctype == cfg["doctype"] and link.link_name == party_name for link in doc.links):
		doc.append("links", {"link_doctype": cfg["doctype"], "link_name": party_name})

	doc.flags.ignore_permissions = True
	if doc.is_new():
		doc.insert()
	else:
		doc.save()
	return {"name": doc.name, "email": email, "mobile": mobile}


def _upsert_address(cfg, party_name, address):
	address = parse_json(address, {})
	address_name = address.get("name")
	if address_name:
		if not frappe.db.exists("Address", address_name):
			frappe.throw(_("Address {0} no longer exists").format(address_name))
		if not _is_linked("Address", address_name, cfg["doctype"], party_name):
			frappe.throw(_("Address {0} does not belong to this record").format(address_name))
		doc = frappe.get_doc("Address", address_name)
	else:
		doc = frappe.new_doc("Address")

	if not (address.get("address_line1") or "").strip():
		frappe.throw(_("Address line 1 is required"), frappe.ValidationError)
	if not (address.get("city") or "").strip():
		frappe.throw(_("City is required"), frappe.ValidationError)

	doc.address_title = (address.get("address_title") or party_name).strip()
	doc.address_type = address.get("address_type") or "Billing"
	doc.address_line1 = address.get("address_line1")
	doc.address_line2 = address.get("address_line2") or None
	doc.city = address.get("city")
	doc.state = address.get("state") or None
	doc.pincode = address.get("pincode") or None
	doc.country = address.get("country") or _default_country()
	doc.phone = address.get("phone") or None
	doc.email_id = address.get("email") or None
	doc.is_primary_address = cint(address.get("is_primary"))
	doc.is_shipping_address = cint(address.get("is_shipping"))

	if not any(link.link_doctype == cfg["doctype"] and link.link_name == party_name for link in doc.links):
		doc.append("links", {"link_doctype": cfg["doctype"], "link_name": party_name})

	doc.flags.ignore_permissions = True
	if doc.is_new():
		doc.insert()
	else:
		doc.save()
	return {"name": doc.name}


def _is_linked(child_doctype, child_name, party_type, party_name):
	return bool(
		frappe.db.exists(
			"Dynamic Link",
			{
				"parenttype": child_doctype,
				"parent": child_name,
				"link_doctype": party_type,
				"link_name": party_name,
			},
		)
	)


def _apply_primary(party_type, name, contact=None, address=None):
	cfg = get_config(party_type)
	updates = {}

	if contact and frappe.db.exists("Contact", contact):
		contact_doc = frappe.get_doc("Contact", contact)
		updates[cfg["contact_field"]] = contact_doc.name
		phones = contact_doc.get("phone_nos") or []
		emails = contact_doc.get("email_ids") or []
		mobile = next((row.phone for row in phones if row.is_primary_mobile_no), None)
		mobile = mobile or (phones[0].phone if phones else None)
		email = next((row.email_id for row in emails if row.is_primary), None)
		email = email or (emails[0].email_id if emails else None)
		if mobile:
			updates["mobile_no"] = mobile
		if email:
			updates["email_id"] = email
		frappe.db.set_value("Contact", contact_doc.name, "is_primary_contact", 1, update_modified=False)

	if address and frappe.db.exists("Address", address):
		updates[cfg["address_field"]] = address
		updates["primary_address"] = get_address_display(address)

	if updates:
		meta = frappe.get_meta(cfg["doctype"])
		updates = {key: value for key, value in updates.items() if meta.has_field(key)}
		frappe.db.set_value(cfg["doctype"], name, updates)


@frappe.whitelist()
def set_primary_contact(party_type, name, contact):
	cfg = get_config(party_type)
	require_permission(cfg["doctype"], "write", frappe.get_doc(cfg["doctype"], name))
	if not _is_linked("Contact", contact, cfg["doctype"], name):
		frappe.throw(_("Contact {0} does not belong to this record").format(contact), frappe.ValidationError)
	_apply_primary(party_type, name, contact=contact)
	return get_party(party_type, name)


@frappe.whitelist()
def set_primary_address(party_type, name, address):
	cfg = get_config(party_type)
	require_permission(cfg["doctype"], "write", frappe.get_doc(cfg["doctype"], name))
	if not _is_linked("Address", address, cfg["doctype"], name):
		frappe.throw(_("Address {0} does not belong to this record").format(address), frappe.ValidationError)
	_apply_primary(party_type, name, address=address)
	return get_party(party_type, name)


@frappe.whitelist()
def delete_contact(party_type, name, contact):
	cfg = get_config(party_type)
	doc = frappe.get_doc(cfg["doctype"], name)
	require_permission(cfg["doctype"], "write", doc)
	if not _is_linked("Contact", contact, cfg["doctype"], name):
		frappe.throw(_("Contact {0} does not belong to this record").format(contact), frappe.ValidationError)

	contact_doc = frappe.get_doc("Contact", contact)
	contact_doc.links = [
		link
		for link in contact_doc.links
		if not (link.link_doctype == cfg["doctype"] and link.link_name == name)
	]
	if contact_doc.links:
		contact_doc.save(ignore_permissions=True)
	else:
		contact_doc.delete(ignore_permissions=True)

	if doc.get(cfg["contact_field"]) == contact:
		frappe.db.set_value(
			cfg["doctype"], name, {cfg["contact_field"]: None, "mobile_no": None, "email_id": None}
		)
	return get_party(party_type, name)


@frappe.whitelist()
def delete_address(party_type, name, address):
	cfg = get_config(party_type)
	doc = frappe.get_doc(cfg["doctype"], name)
	require_permission(cfg["doctype"], "write", doc)
	if not _is_linked("Address", address, cfg["doctype"], name):
		frappe.throw(_("Address {0} does not belong to this record").format(address), frappe.ValidationError)

	address_doc = frappe.get_doc("Address", address)
	address_doc.links = [
		link
		for link in address_doc.links
		if not (link.link_doctype == cfg["doctype"] and link.link_name == name)
	]
	if address_doc.links:
		address_doc.save(ignore_permissions=True)
	else:
		address_doc.delete(ignore_permissions=True)

	if doc.get(cfg["address_field"]) == address:
		frappe.db.set_value(cfg["doctype"], name, {cfg["address_field"]: None, "primary_address": None})
	return get_party(party_type, name)


@frappe.whitelist()
def delete_party(party_type, name):
	cfg = get_config(party_type)
	doc = frappe.get_doc(cfg["doctype"], name)
	require_permission(cfg["doctype"], "delete", doc)
	frappe.delete_doc(cfg["doctype"], name)
	return {"deleted": name}


@frappe.whitelist()
def duplicate_party(party_type, name):
	data = get_party(party_type, name)
	cfg = get_config(party_type)
	if not data.get("name"):
		frappe.throw(_("Party not found"), frappe.DoesNotExistError)

	base_name = f"{data['fields'].get('party_name') or name} (Copy)"
	new_name = base_name
	index = 1
	while frappe.db.exists(cfg["doctype"], {cfg["name_field"]: new_name}):
		index += 1
		new_name = f"{base_name} {index}"

	payload = dict(data["fields"])
	payload["party_name"] = new_name
	payload["image"] = None
	payload["contacts"] = [
		{
			"full_name": contact.get("full_name"),
			"designation": contact.get("designation"),
			"email": contact.get("email"),
			"mobile": contact.get("mobile"),
			"is_primary": contact.get("is_primary"),
		}
		for contact in data["contacts"]
	]
	payload["addresses"] = [
		{
			"address_title": None,
			"address_type": address.get("address_type"),
			"address_line1": address.get("address_line1"),
			"address_line2": address.get("address_line2"),
			"city": address.get("city"),
			"state": address.get("state"),
			"pincode": address.get("pincode"),
			"country": address.get("country"),
			"phone": address.get("phone"),
			"email": address.get("email_id"),
			"is_primary": address.get("is_primary"),
			"is_shipping": address.get("is_shipping"),
		}
		for address in data["addresses"]
	]
	return save_party(party_type, payload)


# ---------------------------------------------------------------------------
# Related documents
# ---------------------------------------------------------------------------

CROSSBORDER_ITEM_FIELDS = [
	"name",
	"item_name",
	"customer",
	"customer_name",
	"crossborder_supplier",
	"status",
	"weight",
	"price",
	"quantity",
	"modified",
]

RELATED_FIELDS = {
	"Quotation": ["name", "transaction_date", "valid_till", "grand_total", "currency", "status", "docstatus"],
	"Sales Order": [
		"name",
		"transaction_date",
		"delivery_date",
		"grand_total",
		"currency",
		"status",
		"docstatus",
	],
	"Sales Invoice": [
		"name",
		"posting_date",
		"grand_total",
		"outstanding_amount",
		"currency",
		"status",
		"docstatus",
	],
	"Delivery Note": ["name", "posting_date", "grand_total", "status", "docstatus"],
}


@frappe.whitelist()
def get_party_related(party_type, name):
	cfg = get_config(party_type)
	require_permission(cfg["doctype"], "read", frappe.get_doc(cfg["doctype"], name))

	item_filters = {"customer": name} if party_type == "Customer" else {"crossborder_supplier": name}
	items = frappe.get_list(
		"Crossborder Item",
		filters=item_filters,
		fields=CROSSBORDER_ITEM_FIELDS,
		order_by="modified desc",
		limit_page_length=100,
	)

	sections = [
		{
			"key": "crossborder_items",
			"label": "Crossborder Items",
			"doctype": "Crossborder Item",
			"route": "/crossborder-item",
			"rows": items,
			"count": len(items),
		}
	]

	for key, label, doctype, route, customer_field in (
		("quotations", "Quotations", "Quotation", "/quotation", "party_name"),
		("sales_orders", "Sales Orders", "Sales Order", "/sales-order", "customer"),
		("sales_invoices", "Sales Invoices", "Sales Invoice", "/app/Sales Invoice", "customer"),
		("delivery_notes", "Delivery Notes", "Delivery Note", "/app/Delivery Note", "customer"),
	):
		rows = _related_rows(doctype, customer_field, party_type, name, RELATED_FIELDS[doctype])
		sections.append(
			{
				"key": key,
				"label": label,
				"doctype": doctype,
				"route": route,
				"rows": rows,
				"count": len(rows),
			}
		)

	return {"party_type": party_type, "name": name, "sections": sections}


def _related_rows(doctype, customer_field, party_type, party_name, fields):
	if party_type == "Customer":
		return frappe.get_list(
			doctype,
			filters={customer_field: party_name},
			fields=fields,
			order_by="modified desc",
			limit_page_length=100,
		)

	if not frappe.get_meta(doctype).has_field("crossborder_supplier"):
		return []
	return frappe.get_list(
		doctype,
		filters={"crossborder_supplier": party_name},
		fields=fields,
		order_by="modified desc",
		limit_page_length=100,
	)


# ---------------------------------------------------------------------------
# Messaging
# ---------------------------------------------------------------------------


@frappe.whitelist()
def send_party_message(party_type, name, channel, subject=None, message=None):
	"""Send an Email / SMS / WhatsApp message to a party's primary contact."""
	cfg = get_config(party_type)
	doc = frappe.get_doc(cfg["doctype"], name)
	require_permission(cfg["doctype"], "read", doc)

	channel = (channel or "Email").strip()
	message = (message or "").strip()
	if not message:
		frappe.throw(_("Message cannot be empty"), frappe.ValidationError)

	contact = _primary_contact_details(cfg, doc)
	recipient = None

	if channel == "Email":
		recipient = contact.get("email") or doc.get("email_id")
		if not recipient:
			frappe.throw(_("No email address on the primary contact"), frappe.ValidationError)
		frappe.sendmail(
			recipients=[recipient],
			subject=subject or _("Message from {0}").format(frappe.local.site),
			message=message,
			reference_doctype=cfg["doctype"],
			reference_name=name,
		)
	elif channel == "SMS":
		recipient = contact.get("mobile") or doc.get("mobile_no")
		if not recipient:
			frappe.throw(_("No mobile number on the primary contact"), frappe.ValidationError)
		from frappe.core.doctype.sms_settings.sms_settings import send_sms

		send_sms([recipient], message)
	elif channel == "WhatsApp":
		recipient = contact.get("mobile") or doc.get("mobile_no")
		if not recipient:
			frappe.throw(_("No mobile number on the primary contact"), frappe.ValidationError)
		if not frappe.db.exists("DocType", "WhatsApp Message"):
			frappe.throw(_("WhatsApp is not installed on this site"), frappe.ValidationError)
		frappe.get_doc(
			{
				"doctype": "WhatsApp Message",
				"message_type": "Text",
				"type": "Outgoing",
				"to": recipient,
				"receiver_number": recipient,
				"message": message,
				"reference_doctype": cfg["doctype"],
				"reference_name": name,
			}
		).insert(ignore_permissions=True)
	else:
		frappe.throw(_("Unsupported channel: {0}").format(channel), frappe.ValidationError)

	return {"channel": channel, "recipient": recipient}


def _primary_contact_details(cfg, doc):
	contact_name = doc.get(cfg["contact_field"])
	if not contact_name or not frappe.db.exists("Contact", contact_name):
		return {}
	contact = frappe.get_doc("Contact", contact_name)
	phones = contact.get("phone_nos") or []
	emails = contact.get("email_ids") or []
	mobile = next((row.phone for row in phones if row.is_primary_mobile_no), None)
	email = next((row.email_id for row in emails if row.is_primary), None)
	return {
		"mobile": mobile or (phones[0].phone if phones else contact.get("mobile_no")),
		"email": email or (emails[0].email_id if emails else contact.get("email_id")),
	}
