import { Mail, MessageCircle, MessageSquare, Send } from "lucide-react";
import { useState } from "react";
import { API, callGet, callPost } from "@/components/pages/common/api";
import {
	Badge,
	Button,
	Field,
	Select,
	Spinner,
	Textarea,
	TextInput,
} from "@/components/pages/common/ui";
import { notify } from "@/utils/notify";

const CHANNEL_META = {
	email: { label: "E-mail", icon: Mail },
	sms: { label: "SMS", icon: MessageSquare },
	whatsapp: { label: "WhatsApp", icon: MessageCircle },
};

/**
 * Channel-aware composer shared by the communication centre and the per-document
 * "Send message" dialog. Sending is always server side: the API resolves the
 * primary contact of every selected party itself.
 */
const Composer = ({ bootstrap, partyType, parties, reference, onSent, compact }) => {
	const channels = bootstrap?.channels || {};
	const firstEnabled = ["email", "sms", "whatsapp"].find((key) => channels[key]?.enabled) || "email";
	const [channel, setChannel] = useState(firstEnabled);
	const [subject, setSubject] = useState("");
	const [message, setMessage] = useState("");
	const [emailTemplate, setEmailTemplate] = useState("");
	const [whatsappTemplate, setWhatsappTemplate] = useState("");
	const [templateVars, setTemplateVars] = useState([]);
	const [templateContext, setTemplateContext] = useState(null);
	const [contextLoading, setContextLoading] = useState(false);
	const [printFormat, setPrintFormat] = useState("");
	const [sending, setSending] = useState(false);
	const [result, setResult] = useState(null);

	const active = channels[channel] || {};
	const hasDocument = Boolean(reference?.doctype && reference?.name);

	const pickChannel = (next) => {
		setChannel(next);
		setResult(null);
	};

	/**
	 * Mirrors the desk dialog: when a document is in context, WABA Suite resolves
	 * the template variables from it (DocField / Computed / Static) and prepares
	 * the print attachment; the user can still override every value.
	 */
	const pickWhatsappTemplate = async (name) => {
		setWhatsappTemplate(name);
		setTemplateContext(null);
		setPrintFormat("");
		const template = (bootstrap?.whatsapp_templates || []).find((row) => row.name === name);
		setTemplateVars(
			(template?.variables || []).map((row, index) => ({
				index: row.index || index + 1,
				type: row.type || "Body",
				label: row.field_name || row.static_value || `Variable ${index + 1}`,
				value: row.static_value || "",
			})),
		);
		if (!name || !hasDocument) return;

		setContextLoading(true);
		try {
			const context = await callGet(API.communication.whatsappContext, {
				doctype: reference.doctype,
				name: reference.name,
				template: name,
			});
			setTemplateContext(context);
			setTemplateVars(
				(context.variables || []).map((row, index) => ({
					index: row.index || index + 1,
					type: row.type || "Body",
					label: row.label || `Variable ${index + 1}`,
					value: row.value && row.value !== "-" ? row.value : "",
				})),
			);
			setPrintFormat(context.default_print_format || "Standard");
		} catch (error) {
			notify.error(error.message);
		} finally {
			setContextLoading(false);
		}
	};

	const send = async () => {
		if (!parties.length) {
			notify.error("Select at least one recipient");
			return;
		}
		setSending(true);
		setResult(null);
		try {
			const response = await callPost(API.communication.send, {
				channel,
				party_type: partyType,
				parties: JSON.stringify(parties),
				message,
				subject,
				email_template: emailTemplate || undefined,
				whatsapp_template: whatsappTemplate || undefined,
				template_values: JSON.stringify(
					templateVars.map((row) => ({ index: row.index, value: row.value || "" })),
				),
				print_format: printFormat || undefined,
				reference_doctype: reference?.doctype,
				reference_name: reference?.name,
			});
			setResult(response);
			notify.success(
				`${response.sent_count} ${CHANNEL_META[channel].label} sent` +
					(response.skipped_count ? ` · ${response.skipped_count} skipped` : ""),
			);
			onSent?.(response);
			if (channel !== "whatsapp") setMessage("");
		} catch (error) {
			notify.error(error.message);
		} finally {
			setSending(false);
		}
	};

	return (
		<div className="space-y-3">
			<div className="flex flex-wrap gap-1 rounded-xl bg-slate-100/80 p-1">
				{Object.entries(CHANNEL_META).map(([key, meta]) => {
					const Icon = meta.icon;
					const enabled = Boolean(channels[key]?.enabled);
					return (
						<button
							key={key}
							type="button"
							disabled={!enabled}
							onClick={() => pickChannel(key)}
							title={enabled ? meta.label : channels[key]?.reason || "Not configured"}
							className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
								channel === key
									? "bg-white text-purple-700 shadow-sm"
									: enabled
										? "text-slate-500 hover:text-slate-700"
										: "cursor-not-allowed text-slate-300"
							}`}
						>
							<Icon size={13} />
							{meta.label}
						</button>
					);
				})}
			</div>

			{!active.enabled ? (
				<p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
					{active.reason || "This channel is not configured."}
				</p>
			) : null}

			{channel === "email" ? (
				<>
					<div className={`grid gap-3 ${compact ? "" : "md:grid-cols-2"}`}>
						<Field label="Subject">
							<TextInput
								value={subject}
								placeholder="Goods ready for collection"
								onChange={(event) => setSubject(event.target.value)}
							/>
						</Field>
						<Field label="E-mail template" hint="Optional — wraps your message">
							<Select
								value={emailTemplate}
								onChange={(event) => setEmailTemplate(event.target.value)}
								options={[
									{ value: "", label: "No template" },
									...(bootstrap?.email_templates || []).map((template) => ({
										value: template.name,
										label: template.name,
									})),
								]}
							/>
						</Field>
					</div>
					<Field label="Message">
						<Textarea
							rows={compact ? 4 : 6}
							value={message}
							placeholder="Write the e-mail body…"
							onChange={(event) => setMessage(event.target.value)}
						/>
					</Field>
				</>
			) : null}

			{channel === "sms" ? (
				<Field label="SMS text" hint={`${message.length} characters`}>
					<Textarea
						rows={4}
						value={message}
						placeholder="Your goods are ready for collection."
						onChange={(event) => setMessage(event.target.value)}
					/>
				</Field>
			) : null}

			{channel === "whatsapp" ? (
				<>
					<Field label="WhatsApp template" required>
						<Select
							value={whatsappTemplate}
							onChange={(event) => pickWhatsappTemplate(event.target.value)}
							options={[
								{ value: "", label: "Select a template" },
								...(bootstrap?.whatsapp_templates || []).map((template) => ({
									value: template.name,
									label: `${template.template_name} · ${template.category || ""}`,
								})),
							]}
						/>
					</Field>

					{contextLoading ? <Spinner label="Reading the template from the document" /> : null}

					{templateContext ? (
						<div className="space-y-1 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs">
							<p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
								Preview · {templateContext.template_name}
							</p>
							{templateContext.filled_header ? (
								<p className="font-semibold text-slate-700">{templateContext.filled_header}</p>
							) : null}
							<p className="whitespace-pre-wrap text-slate-600">{templateContext.filled_body}</p>
							{templateContext.filled_footer ? (
								<p className="text-[11px] text-slate-400">{templateContext.filled_footer}</p>
							) : null}
							{templateContext.filename ? (
								<p className="text-[11px] font-semibold text-emerald-600">
									📎 {templateContext.filename}
								</p>
							) : null}
						</div>
					) : null}

					{templateVars.length ? (
						<div className="grid gap-2 sm:grid-cols-2">
							{templateVars.map((variable, index) => (
								<Field
									key={`${variable.type || "body"}-${variable.index ?? index}`}
									label={`${variable.type || "Body"} {{${variable.index ?? index + 1}}}`}
									hint={variable.label}
								>
									<TextInput
										value={variable.value || ""}
										placeholder={hasDocument ? "Auto-filled from the document" : ""}
										onChange={(event) => {
											const next = [...templateVars];
											next[index] = { ...next[index], value: event.target.value };
											setTemplateVars(next);
										}}
									/>
								</Field>
							))}
						</div>
					) : (
						<p className="text-xs text-slate-400">
							This template has no variables — it is sent as-is.
						</p>
					)}

					{templateContext?.header_type === "DOCUMENT" ? (
						<Field
							label="Print format"
							hint="The document is printed and attached to the WhatsApp message"
						>
							<Select
								value={printFormat}
								onChange={(event) => setPrintFormat(event.target.value)}
								options={[
									{ value: "Standard", label: "Standard" },
									...(templateContext.print_formats || [])
										.filter((name) => name !== "Standard")
										.map((name) => ({ value: name, label: name })),
								]}
							/>
						</Field>
					) : null}

					{templateContext?.header_type === "IMAGE" ? (
						<p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-700">
							This template needs an image header. Attach the image from the desk dialog, or
							pick a TEXT/DOCUMENT template.
						</p>
					) : null}

					<p className="text-[11px] text-slate-400">
						Account: <span className="font-semibold">{channels.whatsapp?.account || "—"}</span> ·
						delivered by WABA Suite
					</p>
				</>
			) : null}

			<div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
				<p className="text-xs text-slate-500">
					{parties.length} selected {parties.length === 1 ? "recipient" : "recipients"} · primary
					contacts only
				</p>
				<Button
					icon={Send}
					size="sm"
					disabled={sending || !active.enabled || !parties.length}
					onClick={send}
				>
					{sending ? "Sending…" : `Send ${CHANNEL_META[channel].label}`}
				</Button>
			</div>

			{sending ? <Spinner label="Sending" /> : null}

			{result ? (
				<div className="space-y-1 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs">
					<div className="flex flex-wrap items-center gap-2">
						<Badge tone="green">{result.sent_count} sent</Badge>
						{result.skipped_count ? (
							<Badge tone="amber">{result.skipped_count} skipped</Badge>
						) : null}
						<span className="text-slate-500">of {result.total} selected</span>
					</div>
					{result.skipped?.length ? (
						<ul className="max-h-32 space-y-0.5 overflow-y-auto text-[11px] text-slate-500">
							{result.skipped.map((row) => (
								<li key={row.party}>
									{row.display}: {row.reason}
								</li>
							))}
						</ul>
					) : null}
				</div>
			) : null}
		</div>
	);
};

export default Composer;
