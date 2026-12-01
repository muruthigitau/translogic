import { useEffect } from "react";
import { useFrappeGetCall } from "frappe-react-sdk";
import { useConfig } from "@/contexts/ConfigContext";
import { useData } from "@/contexts/DataContext";

/**
 * Hydrates the shared DataContext / ConfigContext exactly like
 * /app/:doctype/:id does, so the desk's RightSidebar and DocumentActivity
 * components can be reused unchanged on the custom detail pages.
 */
export const useDeskDocument = (doctype, name) => {
	const { setData, setForm, setNotifications } = useData();
	const { setDoctypeMeta, setConfigData } = useConfig();
	const isNew = !name || name === "new";

	const { data: metaData, error: metaError } = useFrappeGetCall(
		"frappe.desk.form.load.getdoctype",
		{ doctype, with_parent: 1 },
		doctype ? `desk-meta-${doctype}` : null
	);

	const {
		data: docData,
		error: docError,
		mutate: refetchDoc,
	} = useFrappeGetCall(
		"frappe.desk.form.load.getdoc",
		{ doctype, name: isNew ? undefined : name },
		doctype && !isNew ? `desk-doc-${doctype}-${name}` : null
	);

	const { data: notificationData } = useFrappeGetCall(
		"frappe.desk.notifications.get_open_count",
		{ doctype, name: isNew ? undefined : name },
		doctype && !isNew ? `desk-notifications-${doctype}-${name}` : null
	);

	useEffect(() => {
		if (metaError) return;
		setDoctypeMeta(metaData);
		const meta = metaData?.docs?.find((row) => row.name === doctype) || metaData?.docs?.[0];
		if (meta) setConfigData(meta);
	}, [metaData, metaError, doctype, setDoctypeMeta, setConfigData]);

	useEffect(() => {
		if (docError || isNew) return;
		if (docData) {
			setData(docData);
			if (docData.docs?.[0]) setForm(docData.docs[0]);
		}
	}, [docData, docError, isNew, setData, setForm]);

	useEffect(() => {
		if (notificationData?.message?.count !== undefined) {
			setNotifications(notificationData.message.count);
		}
	}, [notificationData, setNotifications]);

	return { deskData: docData, reloadDesk: refetchDoc };
};

export default useDeskDocument;
