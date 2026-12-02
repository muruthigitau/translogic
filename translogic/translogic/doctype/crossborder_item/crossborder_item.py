# Copyright (c) 2026, David Gitau and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document

from translogic.api.settings import get_company_defaults
from translogic.api.utils import default_company


class CrossborderItem(Document):
	def validate(self):
		self.set_company()
		self.set_location_defaults()
		self.validate_required_links()

	def set_company(self):
		"""Company is mandatory; fall back to the session/default company."""
		if not self.company:
			self.company = default_company()
		if not self.company:
			frappe.throw(
				frappe._("No company is configured on this site. Create a Company first."),
				frappe.ValidationError,
			)

	def set_location_defaults(self):
		"""Pre-fill received at / destination from TransLogic Settings."""
		if self.received_at and self.destination:
			return
		defaults = get_company_defaults(self.company)
		self.received_at = self.received_at or defaults.get("received_at")
		self.destination = self.destination or defaults.get("destination")

	def validate_required_links(self):
		"""Company and the two locations are mandatory and must exist."""
		if not frappe.db.exists("Company", self.company):
			frappe.throw(
				frappe._("Company {0} does not exist").format(self.company),
				frappe.ValidationError,
			)
		for fieldname, label in (("received_at", "Received At"), ("destination", "Destination")):
			location = self.get(fieldname)
			if not location:
				frappe.throw(
					frappe._(
						"Set a default {0} location for {1} in TransLogic Settings, or pick one on this item."
					).format(frappe._(label), frappe.bold(self.company)),
					frappe.ValidationError,
				)
			if not frappe.db.exists("Location", location):
				frappe.throw(
					frappe._("{0} location {1} does not exist").format(frappe._(label), location),
					frappe.ValidationError,
				)

	def after_insert(self):
		try:
			self.send_arrival_whatsapp_notification()
		except Exception as e:
			frappe.log_error(
				title="Crossborder Item WhatsApp Notification",
				message=f"Failed to send arrival notification for {self.name}: {e}",
			)

	def before_save(self):
		self.generate_qr_code()
		self.generate_barcode()

	def on_submit(self):
		self.generate_qr_code()
		self.generate_barcode()

	def on_update_after_submit(self):
		self.generate_qr_code()
		self.generate_barcode()

	def send_arrival_whatsapp_notification(self):
		if not frappe.db.exists("DocType", "WhatsApp Message"):
			return

		receiver_no = (
			getattr(self, "mobile_no", None)
			or getattr(self, "phone", None)
			or getattr(self, "contact_no", None)
		)
		if not receiver_no and self.customer:
			if frappe.db.exists("Customer", self.customer):
				receiver_no = frappe.db.get_value("Customer", self.customer, "mobile_no")

		if not receiver_no:
			return

		whatsapp_account = frappe.db.get_single_value("TransLogic Settings", "notification_whatsapp_account")
		if not whatsapp_account:
			whatsapp_account = frappe.db.get_value("WhatsApp Account", {"is_default": 1}, "name") or "Test"

		customer_name = getattr(self, "customer_name", None) or self.customer or "Customer"
		location = getattr(self, "received_at", None) or getattr(self, "destination", None) or "Warehouse"
		qty = getattr(self, "qty", None) or getattr(self, "quantity", None) or 1

		template_name = (
			frappe.db.get_single_value("TransLogic Settings", "goods_received_whatsapp_template") or ""
		)

		tracking_url = frappe.db.get_single_value("TransLogic Settings", "tracking_url") or ""

		message_payload = {
			"template_name": template_name,
			"body_values": [customer_name, self.name, str(qty), location, tracking_url],
			"header": {},
			"buttons": [],
		}

		frappe.get_doc(
			{
				"doctype": "WhatsApp Message",
				"whatsapp_account": whatsapp_account,
				"to": receiver_no,
				"receiver_number": receiver_no,
				"template": template_name,
				"template_name": template_name,
				"message_type": "Template",
				"type": "Outgoing",
				"message": frappe.as_json(message_payload),
				"reference_doctype": "Crossborder Item",
				"reference_name": self.name,
			}
		).insert(ignore_permissions=True)

	def _save_attached_image(self, fieldname, content, file_name, error_title, error_message):
		"""Save generated image content as an attached File and update the field."""
		if not self.name:
			return

		# Remove previous attached file for this field if present
		old_value = self.get(fieldname)
		if old_value:
			try:
				old_file = frappe.get_doc(
					"File",
					{
						"file_url": old_value,
						"attached_to_doctype": self.doctype,
						"attached_to_name": self.name,
					},
				)
				old_file.delete(ignore_permissions=True)
			except frappe.DoesNotExistError:
				# No previous file to replace.
				pass

		_file = frappe.get_doc(
			{
				"doctype": "File",
				"file_name": file_name,
				"is_private": 0,
				"content": content,
				"attached_to_doctype": self.doctype,
				"attached_to_name": self.name,
			}
		)
		_file.insert(ignore_permissions=True)

		self.db_set(fieldname, _file.file_url, commit=False)

	def generate_qr_code(self):
		"""Auto-generate QR code image into the ``qr_code`` field.

		The QR code encodes the tracking URL (from TransLogic Settings)
		prepended with a forward slash to the item name, if a tracking URL
		is configured; otherwise it encodes just the item name.

		Runs on save/submit/update. Failures — including a missing
		``qrcode`` dependency — are logged via ``frappe.log_error``.
		"""
		if not self.name or self.qr_code:
			return

		try:
			from io import BytesIO

			import qrcode

			settings = frappe.get_single("TransLogic Settings")
			tracking_url = settings.get("tracking_url")
			qr_data = f"{tracking_url}/{self.name}" if tracking_url else self.name

			qr = qrcode.QRCode(version=1, box_size=10, border=4)
			qr.add_data(qr_data)
			qr.make(fit=True)
			img = qr.make_image(fill_color="black", back_color="white")

			buffer = BytesIO()
			img.save(buffer, format="PNG")
			buffer.seek(0)

			file_name = f"{self.name}-qr.png".replace("/", "-").replace(" ", "_")

			self._save_attached_image(
				"qr_code",
				buffer.getvalue(),
				file_name,
				"QR Generation",
				f"Failed to generate QR code for {self.name}: {{e}}",
			)

		except ImportError as e:
			frappe.log_error(
				title="Crossborder Item QR Generation",
				message=f"Missing QR dependency for {self.name}: {e}",
			)
		except Exception as e:
			frappe.log_error(
				title="Crossborder Item QR Generation",
				message=f"Failed to generate QR code for {self.name}: {e}",
			)

	def generate_barcode(self):
		"""Auto-generate barcode image into the ``barcode`` field.

		The barcode encodes only the item name (no URL).

		Runs on save/submit/update. Failures — including a missing
		``python-barcode`` dependency — are logged via ``frappe.log_error``.
		"""
		if not self.name or self.barcode:
			return

		try:
			from io import BytesIO

			import barcode
			from barcode.writer import ImageWriter

			code128 = barcode.get("code128", self.name, writer=ImageWriter())
			buffer = BytesIO()
			code128.write(buffer)
			buffer.seek(0)

			file_name = f"{self.name}-barcode.png".replace("/", "-").replace(" ", "_")

			self._save_attached_image(
				"barcode",
				buffer.getvalue(),
				file_name,
				"Barcode Generation",
				f"Failed to generate barcode for {self.name}: {{e}}",
			)

		except ImportError as e:
			frappe.log_error(
				title="Crossborder Item Barcode Generation",
				message=f"Missing barcode dependency for {self.name}: {e}",
			)
		except Exception as e:
			frappe.log_error(
				title="Crossborder Item Barcode Generation",
				message=f"Failed to generate barcode for {self.name}: {e}",
			)
