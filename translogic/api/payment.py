"""Payment Entry API for the TransLogic hub.

A receipt is always tied to a customer. It can be a plain advance, or it can be
allocated against the customer's unpaid / partially paid Sales Invoices — the
invoice list and the allocation limits are always re-read from the ledger, never
from the client.
"""

import frappe
from frappe import _
from frappe.utils import cint, flt, getdate, today

from translogic.api.utils import (
	as_list,
	default_company,
	default_currency,
	doc_meta,
	parse_json,
	require_permission,
)

REFERENCE_DOCTYPE = "Sales Invoice"
TOLERANCE = 0.005  # ignore penny rounding when comparing totals

HEADER_FIELDS = (
	"party",
	"party_name",
	"company",
	"posting_date",
	"mode_of_payment",
	"paid_from",
	"paid_from_account_currency",
	"paid_to",
	"paid_to_account_currency",
	"paid_amount",
	"received_amount",
	"total_allocated_amount",
	"unallocated_amount",
	"reference_no",
	"reference_date",
	"bank_account",
	"status",
	"remarks",
	"docstatus",
)


def _party_account(customer, company):
	if not customer or not frappe.db.exists("Customer", customer):
		frappe.throw(_("Select a valid customer"), frappe.ValidationError)

	from erpnext.accounts.party import get_party_account

	account = get_party_account("Customer", customer, company)
	if not account:
		frappe.throw(
			_("Set a default Receivable account for customer {0} in company {1}").format(
				frappe.bold(customer), frappe.bold(company)
			),
			frappe.ValidationError,
		)
	return account


def _bank_account(pe, paid_to=None):
	from erpnext.accounts.doctype.payment_entry.payment_entry import get_bank_cash_account

	bank = get_bank_cash_account(pe, paid_to or None)
	if not bank:
		frappe.throw(
			_("Set a default Bank or Cash account in company {0}").format(frappe.bold(pe.company)),
			frappe.ValidationError,
		)
	return bank


def _mode_of_payment_options(company):
	"""Modes of payment with their default bank/cash account for the company."""
	options = []
	for row in frappe.get_all(
		"Mode of Payment", filters={"enabled": 1}, fields=["name"], order_by="name asc"
	):
		account = frappe.db.get_value(
			"Mode of Payment Account",
			{"parent": row.name, "company": company},
			"default_account",
		)
		options.append({"name": row.name, "default_account": account})
	return options


def _bank_account_options(company):
	"""Bank Account records of the company, with the currency of their ledger."""
	rows = frappe.get_all(
		"Bank Account",
		filters={"company": company, "disabled": 0},
		fields=["name", "account_name", "account", "bank"],
		order_by="name asc",
		limit_page_length=0,
	)
	accounts = [row.account for row in rows if row.account]
	currencies = (
		{
			row.name: row.account_currency
			for row in frappe.get_all(
				"Account",
				filters={"name": ("in", accounts)},
				fields=["name", "account_currency"],
				limit_page_length=0,
			)
		}
		if accounts
		else {}
	)
	for row in rows:
		row["account_currency"] = currencies.get(row.account)
	return rows


@frappe.whitelist()
def get_payment_bootstrap(customer=None, company=None):
	company = company or default_company()
	party_account = None
	if customer and frappe.db.exists("Customer", customer):
		from erpnext.accounts.party import get_party_account

		party_account = get_party_account("Customer", customer, company)

	return {
		"company": company,
		"companies": frappe.get_all("Company", pluck="name", order_by="name asc"),
		"currency": default_currency(company),
		"posting_date": today(),
		"party_account": party_account,
		"mode_of_payments": _mode_of_payment_options(company),
		"bank_accounts": _bank_account_options(company),
		"bank_cash_accounts": frappe.get_all(
			"Account",
			filters={
				"company": company,
				"is_group": 0,
				"account_type": ("in", ("Bank", "Cash")),
				"disabled": 0,
			},
			fields=["name", "account_currency", "account_type"],
			order_by="name asc",
		),
	}


@frappe.whitelist()
def list_outstanding_invoices(customer, company=None, posting_date=None, search=""):
	"""Unpaid / partially paid invoices of ``customer``, ready to allocate."""
	require_permission("Payment Entry", "create")
	company = company or default_company()
	party_account = _party_account(customer, company)

	from erpnext.accounts.doctype.payment_entry.payment_entry import (
		get_outstanding_reference_documents,
	)

	rows = get_outstanding_reference_documents(
		{
			"posting_date": getdate(posting_date) if posting_date else today(),
			"company": company,
			"party_type": "Customer",
			"payment_type": "Receive",
			"party": customer,
			"party_account": party_account,
			"get_outstanding_invoices": 1,
		}
	)

	account_currency = frappe.get_cached_value("Account", party_account, "account_currency")
	search = (search or "").strip().lower()
	invoices = []
	for row in rows or []:
		if row.get("voucher_type") != REFERENCE_DOCTYPE:
			continue
		if search and search not in (row.get("voucher_no") or "").lower():
			continue
		invoices.append(
			{
				"name": row.get("voucher_no"),
				"posting_date": row.get("posting_date"),
				"due_date": row.get("due_date"),
				"payment_term": row.get("payment_term"),
				"invoice_amount": flt(row.get("invoice_amount")),
				"outstanding_amount": flt(row.get("outstanding_amount")),
				"currency": account_currency,
				"exchange_rate": flt(row.get("exchange_rate")) or 1,
			}
		)
	return invoices


def _load_invoice(name, customer, company, account_currency):
	"""Fetch a submitted invoice and check it can be allocated by this receipt."""
	if not frappe.db.exists(REFERENCE_DOCTYPE, name):
		frappe.throw(_("Sales Invoice {0} does not exist").format(name), frappe.ValidationError)
	if not frappe.has_permission(REFERENCE_DOCTYPE, "read", name):
		frappe.throw(
			_("You do not have permission to read Sales Invoice {0}").format(name),
			frappe.PermissionError,
		)

	invoice = frappe.db.get_value(
		REFERENCE_DOCTYPE,
		name,
		["customer", "company", "docstatus", "outstanding_amount", "currency"],
		as_dict=True,
	)
	if invoice.customer != customer:
		frappe.throw(
			_("Sales Invoice {0} belongs to another customer").format(frappe.bold(name)),
			frappe.ValidationError,
		)
	if invoice.company != company:
		frappe.throw(
			_("Sales Invoice {0} belongs to another company").format(frappe.bold(name)),
			frappe.ValidationError,
		)
	if invoice.docstatus != 1:
		frappe.throw(
			_("Sales Invoice {0} is not submitted").format(frappe.bold(name)),
			frappe.ValidationError,
		)
	if flt(invoice.outstanding_amount) <= 0:
		frappe.throw(
			_("Sales Invoice {0} has nothing outstanding").format(frappe.bold(name)),
			frappe.ValidationError,
		)
	if invoice.currency != account_currency:
		frappe.throw(
			_(
				"Sales Invoice {0} is in {1} but the receivable account is in {2}. "
				"Allocate multi-currency payments from the desk."
			).format(frappe.bold(name), invoice.currency, account_currency),
			frappe.ValidationError,
		)
	return invoice


def _apply_allocations(pe, allocations_payload):
	"""Validate the requested allocations and (re)build the references table."""
	account_currency = pe.paid_from_account_currency
	pe.set("references", [])

	allocations = []
	seen = set()
	for payload in allocations_payload:
		payload = parse_json(payload, {})
		name = payload.get("reference_name") or payload.get("invoice")
		allocated = flt(payload.get("allocated_amount"))
		if not name or allocated <= 0:
			continue
		if name in seen:
			frappe.throw(
				_("Sales Invoice {0} is listed twice").format(frappe.bold(name)),
				frappe.ValidationError,
			)
		seen.add(name)

		invoice = _load_invoice(name, pe.party, pe.company, account_currency)
		outstanding = flt(invoice.outstanding_amount)
		if allocated - outstanding > TOLERANCE:
			frappe.throw(
				_("Row {0}: {1} is more than the outstanding {2} of invoice {3}").format(
					len(allocations) + 1,
					frappe.format(allocated, {"fieldtype": "Currency"}, currency=account_currency),
					frappe.format(outstanding, {"fieldtype": "Currency"}, currency=account_currency),
					frappe.bold(name),
				),
				frappe.ValidationError,
			)
		allocations.append((name, min(allocated, outstanding)))

	total_allocated = sum(allocated for _, allocated in allocations)
	paid_amount = flt(pe.paid_amount)
	if total_allocated - paid_amount > TOLERANCE:
		frappe.throw(
			_("Allocated {0} is more than the payment amount {1}").format(
				frappe.format(total_allocated, {"fieldtype": "Currency"}, currency=account_currency),
				frappe.format(paid_amount, {"fieldtype": "Currency"}, currency=account_currency),
			),
			frappe.ValidationError,
		)

	for name, allocated in allocations:
		pe.append(
			"references",
			{
				"reference_doctype": REFERENCE_DOCTYPE,
				"reference_name": name,
				"allocated_amount": allocated,
			},
		)
	return total_allocated


def _set_amounts(pe, bank, amount):
	from erpnext.accounts.doctype.payment_entry.payment_entry import (
		set_paid_amount_and_received_amount,
	)

	paid_amount, received_amount = set_paid_amount_and_received_amount(
		"Payment Entry",
		pe.paid_from_account_currency,
		bank,
		amount,
		"Receive",
		None,
		pe,
	)
	pe.paid_amount = paid_amount
	pe.received_amount = received_amount


def _prepare(pe, data, company):
	"""Fill party, accounts and amount on a fresh or draft Payment Entry."""
	pe.payment_type = "Receive"
	pe.party_type = "Customer"
	pe.party = data.get("customer") or pe.party
	pe.company = company
	pe.posting_date = getdate(data.get("posting_date")) if data.get("posting_date") else today()
	pe.mode_of_payment = data.get("mode_of_payment") or None
	pe.reference_no = data.get("reference_no") or None
	pe.reference_date = getdate(data.get("reference_date")) if data.get("reference_date") else pe.posting_date
	pe.remarks = data.get("remarks") or None

	paid_to = data.get("paid_to")
	bank_account = data.get("bank_account") or None
	if bank_account:
		account = frappe.db.get_value("Bank Account", bank_account, "account")
		if not account:
			frappe.throw(
				_("Bank Account {0} has no ledger account").format(frappe.bold(bank_account)),
				frappe.ValidationError,
			)
		paid_to = account
	pe.bank_account = bank_account
	pe.paid_from = _party_account(pe.party, pe.company)
	pe.paid_from_account_currency = frappe.get_cached_value("Account", pe.paid_from, "account_currency")
	bank = _bank_account(pe, paid_to)
	pe.paid_to = bank.account
	pe.paid_to_account_currency = bank.account_currency

	amount = flt(data.get("paid_amount"))
	if not amount:
		amount = sum(
			flt(parse_json(row, {}).get("allocated_amount")) for row in as_list(data.get("allocations"))
		)
	if amount <= 0:
		frappe.throw(_("Enter a payment amount greater than zero"), frappe.ValidationError)

	_set_amounts(pe, bank, amount)
	return amount


def _serialize(doc):
	return {
		"doctype": doc.doctype,
		"name": doc.name,
		"docstatus": doc.docstatus,
		"fields": {field: doc.get(field) for field in HEADER_FIELDS},
		"references": [
			{
				"reference_doctype": row.reference_doctype,
				"reference_name": row.reference_name,
				"due_date": row.get("due_date"),
				"total_amount": flt(row.get("total_amount")),
				"outstanding_amount": flt(row.get("outstanding_amount")),
				"allocated_amount": flt(row.get("allocated_amount")),
			}
			for row in doc.get("references") or []
		],
		"permissions": {
			"write": frappe.has_permission("Payment Entry", "write", doc=doc),
			"submit": frappe.has_permission("Payment Entry", "submit", doc=doc),
			"cancel": frappe.has_permission("Payment Entry", "cancel", doc=doc),
			"delete": frappe.has_permission("Payment Entry", "delete", doc=doc),
		},
		"meta": doc_meta(doc),
	}


@frappe.whitelist()
def create_payment_entry(data):
	"""Create a receipt for a customer, optionally allocated to invoices."""
	require_permission("Payment Entry", "create")
	data = parse_json(data, {})

	company = data.get("company") or default_company()
	if not company:
		frappe.throw(
			_("No company is configured on this site. Create a Company first."),
			frappe.ValidationError,
		)

	pe = frappe.new_doc("Payment Entry")
	_prepare(pe, data, company)
	_apply_allocations(pe, as_list(data.get("allocations")))

	pe.insert()
	if cint(data.get("submit")):
		require_permission("Payment Entry", "submit", pe)
		pe.submit()
	return _serialize(pe)


@frappe.whitelist()
def update_payment_entry(name, data):
	"""Edit a draft receipt, including its invoice allocation."""
	doc = frappe.get_doc("Payment Entry", name)
	require_permission("Payment Entry", "write", doc)
	if doc.docstatus != 0:
		frappe.throw(_("Only draft payments can be edited"), frappe.ValidationError)
	if doc.payment_type != "Receive":
		frappe.throw(_("Only receipts can be edited from the hub"), frappe.ValidationError)

	data = parse_json(data, {})
	_prepare(doc, data, data.get("company") or doc.company)
	if "allocations" in data:
		_apply_allocations(doc, as_list(data.get("allocations")))

	doc.save()
	return _serialize(doc)


@frappe.whitelist()
def get_payment(name):
	doc = frappe.get_doc("Payment Entry", name)
	require_permission("Payment Entry", "read", doc)
	return _serialize(doc)


@frappe.whitelist()
def submit_payment_entry(name):
	doc = frappe.get_doc("Payment Entry", name)
	require_permission("Payment Entry", "submit", doc)
	if doc.docstatus != 0:
		frappe.throw(_("Only draft payments can be submitted"), frappe.ValidationError)
	doc.submit()
	return _serialize(doc)


@frappe.whitelist()
def cancel_payment_entry(name):
	doc = frappe.get_doc("Payment Entry", name)
	require_permission("Payment Entry", "cancel", doc)
	if doc.docstatus != 1:
		frappe.throw(_("Only submitted payments can be cancelled"), frappe.ValidationError)
	doc.cancel()
	return _serialize(doc)


@frappe.whitelist()
def delete_payment_entry(name):
	doc = frappe.get_doc("Payment Entry", name)
	require_permission("Payment Entry", "delete", doc)
	if doc.docstatus != 0:
		frappe.throw(_("Cancel the payment before deleting it"), frappe.ValidationError)
	frappe.delete_doc("Payment Entry", name)
	return {"deleted": name}
