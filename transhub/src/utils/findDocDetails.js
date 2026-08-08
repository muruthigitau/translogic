import { useFrappeGetCall } from "frappe-react-sdk";

export const findDocDetails = (slug, type = "doctype") => {
	const doctype = type === "doctype" ? "DocType" : type;

	const { data, error, isLoading } = useFrappeGetCall(
		"frappe.client.get",
		{
			doctype: doctype,
			name: slug,
		},
		slug ? `${type}-${slug}` : null,
	);

	if (isLoading || error || !data?.message) {
		if (error) console.error(`Error fetching dynamic structure for ${slug}:`, error);
		return null;
	}

	const doc = data.message;

	return {
		moduleRoot: null,
		app: doc.app || "",
		app_id: doc.app || "",
		module_id: doc.module ? doc.module.toLowerCase().replace(/\s+/g, "_") : "",
		module: doc.module || "",
		docPath: null,
		doc: {
			id: doc.name,
			name: doc.name,
			route: `/${type}/${doc.name.toLowerCase().replace(/\s+/g, "-")}`,
		},
	};
};

export const getDocDetails = async (slug) => {
	console.log(
		"Use findDocDetails inside a functional React component to execute hooks dynamically.",
	);
};
