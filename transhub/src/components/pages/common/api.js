import { fetchData, postData } from "@/utils/Api";

const cleanMessage = (message) => {
	if (!message || typeof message !== "string") return message;
	try {
		const parsed = JSON.parse(message);
		if (Array.isArray(parsed)) {
			return parsed
				.map((entry) => {
					try {
						return JSON.parse(entry).message || entry;
					} catch {
						return entry;
					}
				})
				.join("\n");
		}
	} catch {
		// Plain string message.
	}
	return message;
};

const unwrap = (response) => {
	if (!response) throw new Error("No response from the server");
	if (response.error) {
		throw new Error(cleanMessage(response.message) || "Request failed");
	}
	// Api.js already resolves Frappe's `{ message }` envelope.
	return response.data;
};

export const callGet = async (method, params = {}) => unwrap(await fetchData(params, method));

export const callPost = async (method, params = {}) => unwrap(await postData(params, method));

export const API = {
	party: {
		bootstrap: "translogic.api.party.get_party_bootstrap",
		list: "translogic.api.party.list_parties",
		get: "translogic.api.party.get_party",
		save: "translogic.api.party.save_party",
		remove: "translogic.api.party.delete_party",
		duplicate: "translogic.api.party.duplicate_party",
		related: "translogic.api.party.get_party_related",
		message: "translogic.api.party.send_party_message",
		setPrimaryContact: "translogic.api.party.set_primary_contact",
		setPrimaryAddress: "translogic.api.party.set_primary_address",
	},
	item: {
		bootstrap: "translogic.api.item.get_item_bootstrap",
		list: "translogic.api.item.list_items",
		get: "translogic.api.item.get_item",
		save: "translogic.api.item.save_item",
		remove: "translogic.api.item.delete_item",
		duplicate: "translogic.api.item.duplicate_item",
		related: "translogic.api.item.get_item_related",
	},
	trade: {
		bootstrap: "translogic.api.trade.get_trade_bootstrap",
		list: "translogic.api.trade.list_trade_documents",
		get: "translogic.api.trade.get_trade_document",
		save: "translogic.api.trade.save_trade_document",
		submit: "translogic.api.trade.submit_trade_document",
		cancel: "translogic.api.trade.cancel_trade_document",
		remove: "translogic.api.trade.delete_trade_document",
		convert: "translogic.api.trade.convert_quotation_to_sales_order",
		searchItems: "translogic.api.trade.search_crossborder_items",
		openQuotations: "translogic.api.trade.list_open_quotations",
	},
	conversion: {
		preview: "translogic.api.conversion.preview_conversion",
		create: "translogic.api.conversion.create_conversion",
	},
	communication: {
		bootstrap: "translogic.api.communication.get_communication_bootstrap",
		list: "translogic.api.communication.list_recipients",
		documentRecipients: "translogic.api.communication.get_document_recipients",
		whatsappContext: "translogic.api.communication.get_whatsapp_context",
		send: "translogic.api.communication.send_communication",
	},
	salesInvoice: {
		get: "translogic.api.sales.get_sales_invoice",
		save: "translogic.api.sales.save_sales_invoice",
		submit: "translogic.api.sales.submit_sales_invoice",
		cancel: "translogic.api.sales.cancel_sales_invoice",
		remove: "translogic.api.sales.delete_sales_invoice",
	},
	payment: {
		bootstrap: "translogic.api.payment.get_payment_bootstrap",
		outstanding: "translogic.api.payment.list_outstanding_invoices",
		get: "translogic.api.payment.get_payment",
		create: "translogic.api.payment.create_payment_entry",
		save: "translogic.api.payment.update_payment_entry",
		submit: "translogic.api.payment.submit_payment_entry",
		cancel: "translogic.api.payment.cancel_payment_entry",
		remove: "translogic.api.payment.delete_payment_entry",
	},
	delivery: {
		bootstrap: "translogic.api.delivery.get_delivery_bootstrap",
		searchItems: "translogic.api.delivery.search_delivery_items",
		scanItem: "translogic.api.delivery.scan_delivery_item",
		sources: "translogic.api.delivery.list_delivery_sources",
		sourceItems: "translogic.api.delivery.get_delivery_source_items",
		get: "translogic.api.delivery.get_delivery_note",
		create: "translogic.api.delivery.create_delivery_note",
		save: "translogic.api.delivery.save_delivery_note",
		check: "translogic.api.delivery.check_delivery_note",
		submit: "translogic.api.delivery.submit_delivery_note",
		cancel: "translogic.api.delivery.cancel_delivery_note",
		remove: "translogic.api.delivery.delete_delivery_note",
	},
	crossborder: {
		bootstrap: "translogic.api.crossborder_flow.get_crossborder_bootstrap",
		get: "translogic.api.crossborder_flow.get_crossborder",
		create: "translogic.api.crossborder_flow.create_crossborder",
		save: "translogic.api.crossborder_flow.save_crossborder",
		startRoute: "translogic.api.crossborder_flow.start_route",
		endRoute: "translogic.api.crossborder_flow.end_route",
		scan: "translogic.api.crossborder_flow.scan_crossborder_item",
		removeItem: "translogic.api.crossborder_flow.remove_crossborder_item",
		remove: "translogic.api.crossborder_flow.delete_crossborder",
	},
	company: {
		context: "translogic.api.settings.get_company_context",
	},
	core: {
		setSessionDefaults:
			"frappe.core.doctype.session_default_settings.session_default_settings.set_session_default_values",
	},
};
