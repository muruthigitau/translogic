import json

import frappe


@frappe.whitelist()
def get_doctype_data(doctype, fields=None, filters=None, page_length=25, start=0):
	try:
		if isinstance(fields, str):
			fields = json.loads(fields)

		if not fields:
			fields = ["*"]
		else:
			for field in ["name", "creation", "modified"]:
				if field not in fields:
					fields.append(field)

		data = frappe.get_list(
			doctype=doctype,
			fields=fields,
			filters=json.loads(filters) if filters else {},
			page_length=page_length,
			start=start,
			order_by="modified desc",
		)
		return data
	except Exception as e:
		frappe.log_error(f"Error in get_doctype_data: {e!s}")
		return []


@frappe.whitelist()
def get_doctype_meta(doctype):
	try:
		return frappe.get_meta(doctype)

	except Exception as e:
		frappe.log_error(f"Error in get_doctype_meta for {doctype}: {e!s}")
		return {"fields": [], "name": doctype}
