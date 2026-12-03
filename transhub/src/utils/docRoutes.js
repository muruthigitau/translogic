import { doctypeToSlug } from "@/utils/doctypeMap";

/**
 * Hub detail routes for the doctypes the app knows how to open.
 *
 * Everything else falls back to the generic `/app/<slug>/<name>` page, so any
 * link field in a form still resolves to a real page.
 */
export const DOCTYPE_ROUTES = {
	Customer: "/customer",
	Supplier: "/crossborder-supplier",
	"Crossborder Supplier": "/crossborder-supplier",
	"Crossborder Item": "/crossborder-item",
	Crossborder: "/crossborder",
	Quotation: "/quotation",
	"Sales Order": "/sales-order",
	"Sales Invoice": "/sales-invoice",
	"Delivery Note": "/delivery-note",
	"Payment Entry": "/payment-entry",
};

/** In-app route for a document, e.g. `/crossborder-item/ML00001`. */
export const getDocRoute = (doctype, name) => {
	if (!doctype || !name) return null;
	const base = DOCTYPE_ROUTES[doctype] || `/app/${doctypeToSlug(doctype)}`;
	return `${base}/${encodeURIComponent(name)}`;
};
