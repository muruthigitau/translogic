import frappe

@frappe.whitelist(allow_guest=True)
def get_website_settings():
	doc = frappe.get_single("Website Settings")

	return doc.as_dict()

@frappe.whitelist(allow_guest=True)
def get_website_sidebar():
    doc = frappe.get_doc("Website Sidebar", "transhub")
    return doc.as_dict()