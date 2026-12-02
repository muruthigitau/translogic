import json
import re

import frappe
import frappe.sessions
from frappe import _

no_cache = 1

SCRIPT_TAG_PATTERN = re.compile(r"\<script[^<]*\</script\>")
CLOSING_SCRIPT_TAG_PATTERN = re.compile(r"</script\>")

DEFAULT_APP_NAME = "TransLogic"
DEFAULT_APP_LOGO = "/assets/translogic/logo.png"
DEFAULT_FAVICON = "/assets/translogic/favicon.png"


def get_branding():
	"""Branding from Website Settings: title prefix, app name, app logo and favicon."""
	website_settings = frappe.get_cached_doc("Website Settings")

	title_prefix = (website_settings.title_prefix or "").strip()
	app_name = (website_settings.app_name or "").strip()
	app_name = app_name or (frappe.get_system_settings("app_name") or "").strip() or DEFAULT_APP_NAME
	app_logo = website_settings.app_logo or DEFAULT_APP_LOGO
	favicon = website_settings.favicon or DEFAULT_FAVICON

	return {
		"title_prefix": title_prefix,
		"app_name": app_name,
		"app_logo": app_logo,
		"favicon": favicon,
		"page_title": build_page_title(title_prefix, app_name),
	}


def build_page_title(title_prefix, page_title):
	"""'{title_prefix} - {page_title}', mirroring Frappe's website title prefix."""
	title_prefix = (title_prefix or "").strip()
	page_title = (page_title or "").strip()

	if not title_prefix:
		return page_title
	if not page_title or page_title.startswith(title_prefix):
		return page_title or title_prefix

	return f"{title_prefix} - {page_title}"


def get_context(context):
	csrf_token = frappe.sessions.get_csrf_token()
	frappe.db.commit()

	if frappe.session.user == "Guest":
		boot = frappe.website.utils.get_boot_data()
	else:
		try:
			boot = frappe.sessions.get()
		except Exception as e:
			raise frappe.SessionBootFailed from e

	boot["push_relay_server_url"] = frappe.conf.get("push_relay_server_url")

	if "server_script_enabled" in frappe.conf:
		enabled = frappe.conf.server_script_enabled
	else:
		enabled = True
	boot["server_script_enabled"] = enabled

	boot_json = frappe.as_json(boot, indent=None, separators=(",", ":"))
	boot_json = SCRIPT_TAG_PATTERN.sub("", boot_json)
	boot_json = CLOSING_SCRIPT_TAG_PATTERN.sub("", boot_json)
	boot_json = json.dumps(boot_json)

	branding = get_branding()
	favicon = branding["favicon"]

	context.update(
		{
			"build_version": frappe.utils.get_build_version(),
			"boot": boot_json,
			"csrf_token": csrf_token,
			"app_name": branding["app_name"],
			"title_prefix": branding["title_prefix"],
			"app_logo": branding["app_logo"],
			"favicon": favicon,
			"page_title": branding["page_title"],
			"icon_96": favicon,
			"apple_touch_icon": favicon,
			"mask_icon": favicon,
			"favicon_svg": favicon,
			"favicon_ico": favicon,
			"sitename": boot.get("sitename") or frappe.local.site,
			"preload_links": "",
		}
	)

	return context


@frappe.whitelist(methods=["POST"], allow_guest=True)
def get_context_for_dev():
	if not frappe.conf.developer_mode:
		frappe.throw(_("This method is only meant for developer mode"))
	return json.loads(get_boot())


def get_boot():
	try:
		boot = frappe.sessions.get()
	except Exception as e:
		raise frappe.SessionBootFailed from e

	boot["push_relay_server_url"] = frappe.conf.get("push_relay_server_url")
	boot_json = frappe.as_json(boot, indent=None, separators=(",", ":"))
	boot_json = SCRIPT_TAG_PATTERN.sub("", boot_json)
	boot_json = CLOSING_SCRIPT_TAG_PATTERN.sub("", boot_json)
	boot_json = json.dumps(boot_json)

	return boot_json
