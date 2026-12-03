import { MessageSquarePlus } from "lucide-react";
import { useState } from "react";
import { API, callGet } from "@/components/pages/common/api";
import { Badge, Button, Checkbox, Modal, Spinner } from "@/components/pages/common/ui";
import { notify } from "@/utils/notify";
import Composer from "./Composer";

/**
 * Per-document message action: e-mails / SMS / WhatsApp the primary contacts of
 * the parties behind the document (customer, supplier, or every party on a trip).
 */
const SendMessageButton = ({
	doctype,
	name,
	label = "Message",
	size = "sm",
	variant = "secondary",
	disabled,
	title,
}) => {
	const [open, setOpen] = useState(false);
	const [loading, setLoading] = useState(false);
	const [bootstrap, setBootstrap] = useState(null);
	const [recipients, setRecipients] = useState([]);
	const [excluded, setExcluded] = useState([]);

	const openDialog = async () => {
		setOpen(true);
		if (bootstrap && recipients.length) return;
		setLoading(true);
		try {
			const [boot, resolved] = await Promise.all([
				callGet(API.communication.bootstrap),
				callGet(API.communication.documentRecipients, { doctype, name }),
			]);
			setBootstrap(boot);
			setRecipients(resolved?.recipients || []);
		} catch (error) {
			notify.error(error.message);
		} finally {
			setLoading(false);
		}
	};

	const keyOf = (row) => `${row.doctype}:${row.party}`;
	const toggle = (key) =>
		setExcluded((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]));

	const selected = recipients.filter((row) => !excluded.includes(keyOf(row)));
	const parties = selected.map((row) => ({ doctype: row.doctype, name: row.party }));

	return (
		<>
			<Button
				variant={variant}
				size={size}
				icon={MessageSquarePlus}
				title={title}
				disabled={disabled}
				onClick={openDialog}
			>
				{label}
			</Button>

			<Modal
				open={open}
				title={name ? `Message · ${name}` : "Send message"}
				onClose={() => setOpen(false)}
				wide
			>
				{loading ? (
					<Spinner label="Loading recipients" />
				) : (
					<div className="space-y-3">
						<div className="max-h-52 space-y-1 overflow-y-auto rounded-xl border border-slate-100 p-2">
							{recipients.length ? (
								recipients.map((row) => {
									const key = keyOf(row);
									return (
										<label
											key={key}
											className="flex cursor-pointer items-center gap-2 rounded-lg px-1 py-1 hover:bg-slate-50"
										>
											<Checkbox
												checked={!excluded.includes(key)}
												onChange={() => toggle(key)}
											/>
											<span className="min-w-0 flex-1">
												<span className="block truncate text-xs font-semibold text-slate-700">
													{row.display}
												</span>
												<span className="block truncate text-[11px] text-slate-400">
													{[
														row.doctype,
														row.email || "no e-mail",
														row.mobile || "no phone",
													].join(" · ")}
												</span>
											</span>
											<Badge tone={row.source === "primary" ? "purple" : "slate"}>
												{row.source}
											</Badge>
										</label>
									);
								})
							) : (
								<p className="px-2 py-3 text-xs text-slate-400">
									No customer or supplier is linked to this document yet.
								</p>
							)}
						</div>

						{bootstrap ? (
							<Composer
								bootstrap={bootstrap}
								partyType={recipients[0]?.doctype}
								parties={parties}
								reference={{ doctype, name }}
								compact
							/>
						) : null}
					</div>
				)}
			</Modal>
		</>
	);
};

export default SendMessageButton;
