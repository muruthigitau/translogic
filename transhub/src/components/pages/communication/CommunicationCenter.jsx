import { Mail, MessageCircle, MessageSquare, RefreshCw, Send, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { API, callGet } from "@/components/pages/common/api";
import {
	Badge,
	Button,
	Card,
	Checkbox,
	EmptyState,
	Field,
	PageShell,
	Select,
	Spinner,
	TextInput,
} from "@/components/pages/common/ui";
import { useNavbar } from "@/contexts/NavbarContext";
import { notify } from "@/utils/notify";
import Composer from "./Composer";

const CHANNEL_ICON = { email: Mail, sms: MessageSquare, whatsapp: MessageCircle };

/**
 * Communication centre: filter any party list, tick the recipients and send
 * e-mail, SMS or a WhatsApp template in bulk. Every send resolves the primary
 * contact on the server.
 */
const CommunicationCenter = () => {
	const { updateDashboardText, updatePageInfo } = useNavbar();
	const [bootstrap, setBootstrap] = useState(null);
	const [partyType, setPartyType] = useState("Customer");
	const [search, setSearch] = useState("");
	const [debounced, setDebounced] = useState("");
	const [group, setGroup] = useState("");
	const [hasEmail, setHasEmail] = useState(false);
	const [hasPhone, setHasPhone] = useState(false);
	const [rows, setRows] = useState([]);
	const [total, setTotal] = useState(0);
	const [truncated, setTruncated] = useState(false);
	const [loading, setLoading] = useState(true);
	const [selected, setSelected] = useState([]);

	useEffect(() => {
		updateDashboardText("Communication");
		updatePageInfo({ text: "Communication", link: "/comm-center" });
	}, [updateDashboardText, updatePageInfo]);

	useEffect(() => {
		callGet(API.communication.bootstrap)
			.then(setBootstrap)
			.catch((error) => notify.error(error.message));
	}, []);

	useEffect(() => {
		const timer = setTimeout(() => setDebounced(search), 300);
		return () => clearTimeout(timer);
	}, [search]);

	const source = useMemo(
		() => (bootstrap?.party_sources || []).find((entry) => entry.doctype === partyType),
		[bootstrap, partyType],
	);

	const load = useCallback(() => {
		setLoading(true);
		callGet(API.communication.list, {
			party_type: partyType,
			search: debounced,
			group: group || undefined,
			has_email: hasEmail ? 1 : 0,
			has_phone: hasPhone ? 1 : 0,
			limit: 100,
		})
			.then((data) => {
				setRows(data?.rows || []);
				setTotal(data?.total || 0);
				setTruncated(Boolean(data?.truncated));
			})
			.catch((error) => notify.error(error.message))
			.finally(() => setLoading(false));
	}, [partyType, debounced, group, hasEmail, hasPhone]);

	useEffect(() => {
		if (bootstrap) load();
	}, [bootstrap, load]);

	useEffect(() => {
		setSelected([]);
	}, [partyType, debounced, group, hasEmail, hasPhone]);

	const keyOf = (row) => `${row.doctype}:${row.party}`;
	const isSelected = (row) => selected.includes(keyOf(row));
	const toggle = (row) => {
		const key = keyOf(row);
		setSelected((prev) =>
			prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
		);
	};
	const toggleAll = () => {
		const pageKeys = rows.map(keyOf);
		setSelected((prev) => (pageKeys.every((key) => prev.includes(key)) ? [] : pageKeys));
	};

	const parties = rows
		.filter(isSelected)
		.map((row) => ({ doctype: row.doctype, name: row.party }));

	return (
		<PageShell
			title="Communication centre"
			subtitle={
				<div className="flex flex-wrap items-center gap-2">
					{Object.entries(CHANNEL_ICON).map(([channel, Icon]) => {
						const info = bootstrap?.channels?.[channel];
						return (
							<Badge
								key={channel}
								tone={info?.enabled ? "green" : "slate"}
								className="flex items-center gap-1"
							>
								<Icon size={11} />
								{channel}
							</Badge>
						);
					})}
					{bootstrap?.channels?.whatsapp?.account ? (
						<span className="text-[11px] text-slate-400">
							WhatsApp account: {bootstrap.channels.whatsapp.account}
						</span>
					) : null}
				</div>
			}
			actions={
				<Button variant="secondary" size="sm" icon={RefreshCw} onClick={load}>
					Refresh
				</Button>
			}
		>
			<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
				<Card icon={Users} title="Recipients" description={`${total} match your filters`}>
					<div className="mb-3 space-y-2">
						<div className="flex flex-wrap gap-1 rounded-xl bg-slate-100/80 p-1">
							{(bootstrap?.party_sources || []).map((entry) => (
								<button
									key={entry.doctype}
									type="button"
									onClick={() => setPartyType(entry.doctype)}
									className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
										partyType === entry.doctype
											? "bg-white text-purple-700 shadow-sm"
											: "text-slate-500 hover:text-slate-700"
									}`}
								>
									{entry.label}
								</button>
							))}
						</div>

						<div className="grid gap-2 sm:grid-cols-2">
							<Field label="Search">
								<TextInput
									value={search}
									placeholder="Name, id, e-mail or phone"
									onChange={(event) => setSearch(event.target.value)}
								/>
							</Field>
							<Field label={source?.group_field?.replace("_", " ") || "Group"}>
								<Select
									value={group}
									onChange={(event) => setGroup(event.target.value)}
									options={[
										{ value: "", label: "All" },
										...(source?.groups || []).map((name) => ({ value: name, label: name })),
									]}
								/>
							</Field>
						</div>

						<div className="flex flex-wrap items-center gap-4">
							<Checkbox
								label="Has e-mail"
								checked={hasEmail}
								onChange={(event) => setHasEmail(event.target.checked)}
							/>
							<Checkbox
								label="Has phone"
								checked={hasPhone}
								onChange={(event) => setHasPhone(event.target.checked)}
							/>
							<button
								type="button"
								onClick={toggleAll}
								className="ml-auto text-xs font-semibold text-purple-700 hover:underline"
							>
								{rows.length && rows.every(isSelected) ? "Clear page" : "Select page"}
							</button>
						</div>
					</div>

					{loading ? (
						<Spinner label="Loading contacts" />
					) : rows.length ? (
						<div className="max-h-[26rem] divide-y divide-slate-50 overflow-y-auto rounded-xl border border-slate-100">
							{rows.map((row) => (
								<label
									key={keyOf(row)}
									className="flex cursor-pointer items-center gap-2 px-3 py-2 hover:bg-slate-50"
								>
									<Checkbox checked={isSelected(row)} onChange={() => toggle(row)} />
									<span className="min-w-0 flex-1">
										<span className="block truncate text-xs font-semibold text-slate-800">
											{row.display}
										</span>
										<span className="block truncate text-[11px] text-slate-400">
											{[row.email || "no e-mail", row.mobile || "no phone"].join(" · ")}
										</span>
									</span>
									<Badge tone={row.source === "primary" ? "purple" : "slate"}>
										{row.source}
									</Badge>
								</label>
							))}
						</div>
					) : (
						<EmptyState
							title="No contacts match"
							description="Adjust the filters or clear the search."
						/>
					)}

					{truncated ? (
						<p className="mt-2 text-[11px] text-slate-400">
							Showing the 500 most recent matches — refine the filters to see more.
						</p>
					) : null}
				</Card>

				<Card
					icon={Send}
					title="Compose"
					description={`${selected.length} selected`}
					className="lg:sticky lg:top-2 lg:self-start"
				>
					{bootstrap ? (
						<Composer
							bootstrap={bootstrap}
							partyType={partyType}
							parties={parties}
							onSent={() => load()}
						/>
					) : (
						<Spinner label="Loading channels" />
					)}
				</Card>
			</div>
		</PageShell>
	);
};

export default CommunicationCenter;
