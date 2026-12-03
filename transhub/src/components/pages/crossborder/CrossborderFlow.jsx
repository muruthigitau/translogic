import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  CircleDot,
  PackageCheck,
  Rocket,
  Route as RouteIcon,
  Trash2,
  TriangleAlert,
  User,
} from "lucide-react";
import { useNavbar } from "@/contexts/NavbarContext";
import { useModal } from "@/contexts/ModalContext";
import DocLink from "@/components/common/DocLink";
import SendMessageButton from "@/components/pages/communication/SendMessageButton";
import { API, callGet, callPost } from "@/components/pages/common/api";
import DetailShell from "@/components/pages/common/DetailShell";
import useDeskDocument from "@/components/pages/common/useDeskDocument";
import ScanPad from "@/components/common/scanner/ScanPad";
import DocumentActivity from "@/components/form/DocumentActivity";
import RightSidebar from "@/components/form/RightSidebar";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  PageShell,
  Select,
  Spinner,
  TextInput,
} from "@/components/pages/common/ui";
import { notify } from "@/utils/notify";
import RouteStepper from "./RouteStepper";
import StopEditor from "./StopEditor";

const BASE_PATH = "/crossborder";

const STATUS_TONE = { New: "slate", "In Transit": "amber", Offloaded: "green" };
const ITEM_TONE = {
  New: "slate",
  Received: "blue",
  Loading: "amber",
  "In Transit": "amber",
  Offloaded: "green",
  "Ready For Collection": "purple",
  Dispatched: "green",
};

const emptyForm = {
  company: "",
  loading_point: "",
  destination: "",
  vehicle: "",
  driver: "",
  stops: [],
};

const formFromDoc = (doc) => ({
  company: doc?.company || "",
  loading_point: doc?.loading_point || "",
  destination: doc?.destination || "",
  vehicle: doc?.vehicle || "",
  driver: doc?.driver || "",
  stops: (doc?.route_stops || []).map((stop) => ({ type: stop.type, location: stop.location })),
});

const defaultStops = (loadingPoint, destination) =>
  [
    loadingPoint ? { type: "Loading", location: loadingPoint } : null,
    destination ? { type: "Offloading", location: destination } : null,
  ].filter(Boolean);

const withStops = (current, stops) => ({
  ...current,
  stops,
  loading_point: stops.find((stop) => stop.type === "Loading")?.location || current.loading_point,
  destination:
    [...stops].reverse().find((stop) => stop.type === "Offloading")?.location || current.destination,
});

const payloadFromForm = (form) => ({
  company: form.company,
  loading_point: form.loading_point,
  destination: form.destination,
  vehicle: form.vehicle,
  driver: form.driver,
  route_stops: form.stops,
});

const ItemsTable = ({ items = [], readOnly, onRemove }) => {
  if (!items.length) {
    return (
      <EmptyState
        title="Nothing on the van yet"
        description="Start the loading step and scan the first label — items appear here as they move."
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-100">
      <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
        <thead className="bg-slate-50/80">
          <tr>
            {["Item", "Customer", "Received at", "Destination", "Status", ""].map((label) => (
              <th
                key={label}
                className="whitespace-nowrap px-2.5 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-500"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {items.map((item) => (
            <tr key={item.name}>
              <td className="px-2.5 py-2">
                <DocLink doctype="Crossborder Item" name={item.name} className="font-semibold" />
                <div className="text-[11px] text-slate-500">{item.item_name || "—"}</div>
              </td>
              <td className="px-2.5 py-2 text-xs text-slate-600">
                {item.customer ? (
                  <DocLink doctype="Customer" name={item.customer}>
                    {item.customer_name || item.customer}
                  </DocLink>
                ) : (
                  item.customer_name || "—"
                )}
              </td>
              <td className="px-2.5 py-2 text-xs text-slate-600">{item.received_at || "—"}</td>
              <td className="px-2.5 py-2 text-xs text-slate-600">{item.destination || "—"}</td>
              <td className="px-2.5 py-2">
                <Badge tone={ITEM_TONE[item.status] || "slate"}>{item.status || "New"}</Badge>
              </td>
              <td className="w-10 px-2 py-2">
                {readOnly ? null : (
                  <button
                    type="button"
                    title="Remove from journey"
                    onClick={() => onRemove?.(item)}
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const CrossborderFlow = () => {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const navigate = useNavigate();
  const { updateDashboardText, updatePageInfo } = useNavbar();
  const { confirm } = useModal();

  const [bootstrap, setBootstrap] = useState(null);
  const [doc, setDoc] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState("");

  const { reloadDesk } = useDeskDocument("Crossborder", isNew ? null : id);
  const reloadDeskRef = useRef(reloadDesk);
  reloadDeskRef.current = reloadDesk;

  const applyDoc = useCallback((next) => {
    setDoc(next);
    setForm(formFromDoc(next));
    reloadDeskRef.current?.();
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await callGet(API.crossborder.bootstrap);
        if (cancelled) return;
        setBootstrap(data);
        setForm((current) => {
          const company = current.company || data.company || "";
          const loadingPoint = current.loading_point || data.loading_point || "";
          const destination = current.destination || data.destination || "";
          return {
            ...current,
            company,
            loading_point: loadingPoint,
            destination,
            stops: current.stops.length
              ? current.stops
              : defaultStops(loadingPoint, destination),
          };
        });
      } catch (error) {
        if (!cancelled) notify.error(error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isNew) {
      setLoading(false);
      updateDashboardText("Crossborder");
      updatePageInfo({ text: "Crossborder · new journey", link: BASE_PATH });
      return;
    }

    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    (async () => {
      try {
        const data = await callGet(API.crossborder.get, { name: id });
        if (cancelled) return;
        applyDoc(data);
        updateDashboardText("Crossborder");
        updatePageInfo({ text: `Crossborder · ${data.name}`, link: `${BASE_PATH}/${data.name}` });
      } catch (error) {
        if (cancelled) return;
        setNotFound(true);
        notify.error(error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, isNew, applyDoc, updateDashboardText, updatePageInfo]);

  const companyDefaults = bootstrap?.company_defaults || {};

  const changeCompany = (company) => {
    const defaults = companyDefaults[company] || {};
    const loadingPoint = defaults.received_at || "";
    const destination = defaults.destination || "";
    setForm((current) =>
      withStops(
        { ...current, company, loading_point: loadingPoint, destination },
        defaultStops(loadingPoint, destination),
      ),
    );
  };

  const createJourney = async () => {
    setBusy("create");
    try {
      const created = await callPost(API.crossborder.create, { payload: payloadFromForm(form) });
      notify.success(`Journey ${created.name} created`);
      navigate(`${BASE_PATH}/${created.name}`);
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy("");
    }
  };

  const startStep = async (step) => {
    setBusy(step.name);
    try {
      applyDoc(await callPost(API.crossborder.startRoute, { name: doc.name, route: step.name }));
      notify.success(`${step.type} started at ${step.location}`);
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy("");
    }
  };

  const endStep = async (step) => {
    setBusy(step.name);
    try {
      const result = await callPost(API.crossborder.endRoute, { name: doc.name, route: step.name });
      applyDoc(result);
      if (result.missing?.length) {
        notify.warning(
          `${step.type} ended, but ${result.missing.length} item(s) were not ${
            step.type === "Loading" ? "loaded" : "offloaded"
          }: ${result.missing.join(", ")}`,
        );
      } else {
        notify.success(`${step.type} at ${step.location} completed`);
      }
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy("");
    }
  };

  const scanItem = async (code) => {
    const payload = await callPost(API.crossborder.scan, { name: doc.name, code });
    applyDoc(payload);
    const info = payload.scan || {};
    if (info.warning) {
      return { tone: "warning", code: info.item, message: info.warning };
    }
    return {
      tone: "success",
      code: info.item || code,
      message: `${info.item_name ? `${info.item_name} · ` : ""}${info.status || "Moved"}`,
    };
  };

  const removeItem = async (item) => {
    const ok = await confirm({
      title: "Remove item from journey?",
      message: `${item.name} leaves this journey. Its own status is not changed.`,
      confirmText: "Remove",
      tone: "danger",
    });
    if (!ok) return;
    try {
      applyDoc(await callPost(API.crossborder.removeItem, { name: doc.name, item: item.name }));
    } catch (error) {
      notify.error(error);
    }
  };

  const deleteJourney = async () => {
    const ok = await confirm({
      title: "Delete journey?",
      message: `${doc.name} will be removed. This cannot be undone.`,
      confirmText: "Delete",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await callPost(API.crossborder.remove, { name: doc.name });
      notify.success(`Journey ${doc.name} deleted`);
      navigate(BASE_PATH);
    } catch (error) {
      notify.error(error);
    }
  };

  const pointsLocked = useMemo(
    () => Boolean(doc?.route_stops?.some((step) => step.status !== "Pending")),
    [doc],
  );

  if (loading || (!isNew && doc?.name !== id && !notFound)) {
    return (
      <PageShell title="Crossborder journey">
        <Spinner label="Loading journey" />
      </PageShell>
    );
  }

  if (!isNew && !doc) {
    return (
      <PageShell title="Crossborder journey">
        <EmptyState
          title="Journey not available"
          description="It may have been deleted, or you may not have permission to open it."
          action={
            <Button size="sm" onClick={() => navigate(BASE_PATH)}>
              Back to journeys
            </Button>
          }
        />
      </PageShell>
    );
  }

  if (isNew) {
    const locations = bootstrap?.locations || [];
    const companyOptions = (bootstrap?.companies || []).map((name) => ({ value: name, label: name }));
    const hasDefaults = Boolean(companyDefaults[form.company]?.received_at || form.loading_point);

    return (
      <PageShell
        title="New crossborder journey"
        subtitle="The loading point, destination and the two route steps follow the company you pick."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => navigate(BASE_PATH)}>
              Cancel
            </Button>
            <Button
              size="sm"
              icon={Rocket}
              disabled={!form.company || busy === "create"}
              onClick={createJourney}
            >
              Start journey
            </Button>
          </>
        }
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <Card icon={RouteIcon} title="Journey" className="lg:col-span-2">
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Company" required hint="Drives the points and the route steps">
                <Select
                  value={form.company}
                  onChange={(event) => changeCompany(event.target.value)}
                  options={companyOptions}
                />
              </Field>
              <Field label="Vehicle">
                <Select
                  value={form.vehicle}
                  onChange={(event) => setForm({ ...form, vehicle: event.target.value })}
                  options={(bootstrap?.vehicles || []).map((name) => ({ value: name, label: name }))}
                />
              </Field>
              <Field
                label="Loading point"
                hint={hasDefaults ? "Prefilled from the company defaults" : undefined}
              >
                <Select
                  value={form.loading_point}
                  onChange={(event) => setForm({ ...form, loading_point: event.target.value })}
                  options={locations.map((name) => ({ value: name, label: name }))}
                />
              </Field>
              <Field
                label="Destination"
                hint={hasDefaults ? "Prefilled from the company defaults" : undefined}
              >
                <Select
                  value={form.destination}
                  onChange={(event) => setForm({ ...form, destination: event.target.value })}
                  options={locations.map((name) => ({ value: name, label: name }))}
                />
              </Field>
              <Field label="Driver">
                <TextInput
                  value={form.driver}
                  placeholder="Driver"
                  onChange={(event) => setForm({ ...form, driver: event.target.value })}
                />
              </Field>
            </div>

            {!form.company ? (
              <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
                <TriangleAlert size={14} className="mt-0.5 shrink-0" />
                No company in TransLogic Settings yet — pick a company to load its defaults.
              </p>
            ) : null}
          </Card>

          <Card
            icon={CircleDot}
            title="Route steps"
            description="Generated from the company defaults — edit freely"
          >
            <StopEditor
              stops={form.stops}
              locations={locations}
              onChange={(stops) => setForm(withStops(form, stops))}
            />
            <p className="mt-3 text-[11px] text-slate-500">
              Steps can be changed until the first one starts; after that the journey is locked so
              scanned items cannot fall out of sync.
            </p>
          </Card>
        </div>
      </PageShell>
    );
  }

  const state = doc?.state || {};
  const runningStep = state.current_route;
  const scanDisabled = !state.can_scan;
  const scanTitle = runningStep
    ? `Scan to ${runningStep.type.toLowerCase()} at ${runningStep.location}`
    : "Scanning";

  const scanHint = runningStep
    ? runningStep.type === "Loading"
      ? `Labels for items received at ${runningStep.location}. Any QR/barcode or tracking link holding the item code works.`
      : `Labels for items heading to ${runningStep.location}. Only items already loaded can be offloaded.`
    : "Start a loading or offloading step first, then scanning becomes available.";

  return (
    <DetailShell
      title={doc.name}
      backLink={BASE_PATH}
      badges={
        <>
          <Badge tone={STATUS_TONE[doc.status] || "slate"}>{doc.status || "New"}</Badge>
          <Badge tone="blue">{doc.company}</Badge>
          {doc.vehicle ? <span>{doc.vehicle}</span> : null}
          {doc.driver ? <span>· {doc.driver}</span> : null}
          <span>
            {state.items_total || 0} item{state.items_total === 1 ? "" : "s"} · {state.items_done || 0}{" "}
            done
          </span>
          {doc.current_action ? (
            <span className="font-semibold text-amber-600">{doc.current_action}</span>
          ) : null}
        </>
      }
      actions={
        <>
          <SendMessageButton doctype="Crossborder" name={doc.name} />
          <Button
            variant="danger"
            size="sm"
            icon={Trash2}
            disabled={pointsLocked}
            onClick={deleteJourney}
          >
            Delete
          </Button>
        </>
      }
      sidebar={<RightSidebar reloadData={async () => reloadDesk?.()} />}
      activity={
        <DocumentActivity
          reloadData={async () => {
            await reloadDesk?.();
          }}
        />
      }
    >
      <Card
        icon={RouteIcon}
        title="Loading & offloading"
        description="Start a step, scan every label, then end the step."
        actions={
          runningStep ? (
            <Badge tone="amber">Running: {runningStep.type.toLowerCase()}</Badge>
          ) : state.completed ? (
            <Badge tone="green">Journey complete</Badge>
          ) : null
        }
      >
        <RouteStepper
          steps={doc.route_stops}
          busy={Boolean(busy)}
          onStart={startStep}
          onEnd={endStep}
        />
      </Card>

      <Card
        icon={PackageCheck}
        title={scanTitle}
        description="Handheld scanners and the camera both work — no need to click the input."
        className={runningStep ? "ring-1 ring-purple-100" : ""}
      >
        <ScanPad
          label={scanTitle}
          hint={scanHint}
          disabled={scanDisabled}
          disabledReason="Start a step to scan"
          onScan={scanItem}
          extraActions={runningStep ? <Badge tone="purple">{runningStep.location}</Badge> : null}
        />
      </Card>

      <Card
        icon={User}
        title="Items on this journey"
        description="Statuses move automatically as items are scanned."
      >
        <ItemsTable items={doc.items || []} readOnly={state.completed} onRemove={removeItem} />
      </Card>
    </DetailShell>
  );
};

export default CrossborderFlow;
