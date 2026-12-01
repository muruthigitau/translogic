export const COUNTRY_CODES = [
	{ code: "+254", country: "Kenya" },
	// SADC member states
	{ code: "+244", country: "Angola" },
	{ code: "+267", country: "Botswana" },
	{ code: "+269", country: "Comoros" },
	{ code: "+243", country: "DR Congo" },
	{ code: "+268", country: "Eswatini" },
	{ code: "+266", country: "Lesotho" },
	{ code: "+261", country: "Madagascar" },
	{ code: "+265", country: "Malawi" },
	{ code: "+230", country: "Mauritius" },
	{ code: "+258", country: "Mozambique" },
	{ code: "+264", country: "Namibia" },
	{ code: "+248", country: "Seychelles" },
	{ code: "+27", country: "South Africa" },
	{ code: "+255", country: "Tanzania" },
	{ code: "+260", country: "Zambia" },
	{ code: "+263", country: "Zimbabwe" },
];

export const DEFAULT_COUNTRY_CODE = "+254";

/** Split an E.164-ish number into a dial code and the local number. */
export const splitPhone = (value) => {
	const raw = String(value || "").trim();
	if (!raw) return { code: DEFAULT_COUNTRY_CODE, number: "" };
	if (raw.startsWith("+")) {
		const code = COUNTRY_CODES.map((item) => item.code)
			.sort((a, b) => b.length - a.length)
			.find((candidate) => raw.startsWith(candidate));
		if (code) {
			return { code, number: raw.slice(code.length).trim() };
		}
		const fallback = raw.match(/^(\+\d{1,3})(.*)$/);
		if (fallback) {
			return { code: fallback[1], number: fallback[2].trim() };
		}
	}
	return { code: DEFAULT_COUNTRY_CODE, number: raw };
};

/** Always store the number with its country code. */
export const joinPhone = (code, number) => {
	let digits = String(number || "").replace(/[^\d]/g, "");
	if (!digits) return "";
	// Local numbers are often typed as 0712… — drop the trunk zero.
	if (digits.startsWith("0")) digits = digits.replace(/^0+/, "");
	return `${code || DEFAULT_COUNTRY_CODE}${digits}`;
};

export const money = (value, currency = "KES") => {
	const amount = Number(value || 0);
	try {
		return new Intl.NumberFormat("en-KE", {
			style: "currency",
			currency: currency || "KES",
			maximumFractionDigits: 2,
		}).format(amount);
	} catch {
		return `${currency || ""} ${amount.toFixed(2)}`;
	}
};

export const shortDate = (value) => (value ? String(value).slice(0, 10) : "—");

export const statusTone = (status) => {
	const normalized = String(status || "").toLowerCase();
	if (
		["paid", "completed", "closed", "ordered", "offloaded", "dispatched"].includes(normalized)
	) {
		return "green";
	}
	if (["cancelled", "lost", "expired", "overdue"].includes(normalized)) {
		return "rose";
	}
	if (["open", "in transit", "loading", "received", "partially ordered"].includes(normalized)) {
		return "amber";
	}
	if (["new", "draft", "ready for collection"].includes(normalized)) {
		return "purple";
	}
	return "slate";
};

export const docStatusLabel = (docstatus) =>
	({ 0: "Draft", 1: "Submitted", 2: "Cancelled" }[Number(docstatus)] || "Draft");

export const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
