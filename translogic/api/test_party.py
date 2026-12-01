# Copyright (c) 2026, David Gitau and Contributors
# See license.txt

import uuid

import frappe
from frappe.tests import IntegrationTestCase

from translogic.api.item import delete_item, save_item
from translogic.api.party import (
	delete_party,
	duplicate_party,
	get_party,
	get_party_related,
	save_party,
	set_primary_contact,
)

RUN = uuid.uuid4().hex[:8]
PARTY_TYPE = "Crossborder Supplier"


def unique(prefix):
	return f"{prefix} {RUN}-{uuid.uuid4().hex[:4]}"


def party_payload(name):
	return {
		"party_name": name,
		"type": "Company",
		"tax_id": "P051234567X",
		"contacts": [
			{
				"full_name": "Primary Person",
				"email": "primary@example.com",
				"mobile": "+254712345678",
				"is_primary": 1,
			},
			{
				"full_name": "Second Person",
				"email": "second@example.com",
				"mobile": "+254798765432",
			},
		],
		"addresses": [
			{
				"address_type": "Billing",
				"address_line1": "1 Test Road",
				"city": "Nairobi",
				"country": "Kenya",
				"is_primary": 1,
			}
		],
	}


class TestPartyAPI(IntegrationTestCase):
	def test_party_lifecycle(self):
		party_name = unique("TL API Test Supplier")
		created = save_party(PARTY_TYPE, party_payload(party_name))

		# The primary contact's mobile (with country code) lands on the party.
		self.assertEqual(created["fields"]["mobile_no"], "+254712345678")
		self.assertEqual(created["fields"]["tax_id"], "P051234567X")
		self.assertEqual(len(created["contacts"]), 2)
		self.assertEqual(len(created["addresses"]), 1)
		self.assertEqual(created["addresses"][0]["country"], "Kenya")

		# Any contact can be promoted to primary.
		second = next(contact for contact in created["contacts"] if not contact["is_primary"])
		updated = set_primary_contact(PARTY_TYPE, party_name, second["name"])
		self.assertEqual(updated["fields"]["mobile_no"], "+254798765432")
		self.assertEqual([row["is_primary"] for row in updated["contacts"]].count(1), 1)

		# Related documents always returns every section.
		related = get_party_related(PARTY_TYPE, party_name)
		self.assertEqual(len(related["sections"]), 5)
		self.assertEqual(related["sections"][0]["key"], "crossborder_items")

		# Duplicating copies contacts and addresses to the new party.
		copied = duplicate_party(PARTY_TYPE, party_name)
		self.assertNotEqual(copied["name"], party_name)
		self.assertEqual(len(copied["contacts"]), 2)
		self.assertEqual(len(copied["addresses"]), 1)
		self.assertEqual(get_party(PARTY_TYPE, copied["name"])["fields"]["party_name"], copied["name"])

		delete_party(PARTY_TYPE, copied["name"])
		self.assertFalse(frappe.db.exists(PARTY_TYPE, copied["name"]))
		delete_party(PARTY_TYPE, party_name)

	def test_blank_contact_name_defaults_to_party_name(self):
		party_name = unique("TL API Blank Contact")
		payload = party_payload(party_name)
		payload["contacts"] = [
			{
				"full_name": "",
				"email": "blank@example.com",
				"mobile": "+254700000001",
				"is_primary": 1,
			}
		]
		created = save_party(PARTY_TYPE, payload)
		self.assertEqual(created["contacts"][0]["full_name"], party_name)
		delete_party(PARTY_TYPE, party_name)

	def test_party_can_save_without_contacts_or_addresses(self):
		party_name = unique("TL API No Contacts")
		payload = party_payload(party_name)
		payload["contacts"] = []
		payload["addresses"] = []
		created = save_party(PARTY_TYPE, payload)
		self.assertEqual(created["contacts"], [])
		self.assertEqual(created["addresses"], [])
		delete_party(PARTY_TYPE, party_name)

	def test_contact_requires_email_or_mobile(self):
		party_name = unique("TL API Contact Detail")
		payload = party_payload(party_name)
		payload["contacts"] = [{"full_name": "No Details", "is_primary": 1}]
		with self.assertRaises(frappe.ValidationError):
			save_party(PARTY_TYPE, payload)

	def test_crossborder_item_has_independent_customer_and_supplier(self):
		customer_name = unique("TL API Test Customer")
		supplier_name = unique("TL API Test Supplier")
		customer = save_party("Customer", party_payload(customer_name))
		supplier = save_party(PARTY_TYPE, party_payload(supplier_name))

		item = save_item(
			{
				"item_name": "Independent links",
				"customer": customer["name"],
				"crossborder_supplier": supplier["name"],
			}
		)
		self.assertEqual(item["fields"]["customer"], customer["name"])
		self.assertEqual(item["fields"]["customer_name"], customer_name)
		self.assertEqual(item["fields"]["crossborder_supplier"], supplier["name"])

		# Customer is mandatory; the Crossborder Supplier is not.
		with self.assertRaises(frappe.ValidationError):
			save_item({"item_name": "No customer"})

		item_without_supplier = save_item({"item_name": "No supplier", "customer": customer["name"]})
		self.assertFalse(item_without_supplier["fields"]["crossborder_supplier"])

		delete_item(item["name"])
		delete_item(item_without_supplier["name"])
		delete_party(PARTY_TYPE, supplier["name"])
		delete_party("Customer", customer["name"])
