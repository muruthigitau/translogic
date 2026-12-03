import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Copy, FileText, ListOrdered, Plus, Printer, Save, Send, Trash2, XCircle } from "lucide-react";
import { useNavbar } from "@/contexts/NavbarContext";
import { useModal } from "@/contexts/ModalContext";
import DocLink from "@/components/common/DocLink";
import SendMessageButton from "@/components/pages/communication/SendMessageButton";
import { API, callGet, callPost } from "@/components/pages/common/api";
import DetailShell from "@/components/pages/common/DetailShell";
import useDeskDocument from "@/components/pages/common/useDeskDocument";
import {
  Badge,
  Button,
  Card,
  Spinner,
} from "@/components/pages/common/ui";
import DocumentActivity from "@/components/form/DocumentActivity";
import RightSidebar from "@/components/form/RightSidebar";
import { docStatusLabel, statusTone } from "@/components/pages/common/constants";
import TradeHeader from "./TradeHeader";
import ConvertModal from "./ConvertModal";
import TradeLines, {
  linesFromDocument,
  linesToServer,
} from "./TradeLines";
import { notify } from "@/utils/notify";

const BASE_PATHS = {
  Quotation: "/quotation",
  "Sales Order": "/sales-order",
};

// Where to send the user once a converted document has been created.
const DETAIL_PATHS = {
  "Sales Order": (name) => `/sales-order/${encodeURIComponent(name)}`,
  "Sales Invoice": (name) => `/sales-invoice/${encodeURIComponent(name)}`,
  "Delivery Note": (name) => `/app/Delivery Note/${encodeURIComponent(name)}`,
};

const NEXT_DOCUMENTS = {
  Quotation: [{ doctype: "Sales Order", label: "Convert to Sales Order" }],
  "Sales Order": [
    { doctype: "Sales Invoice", label: "Create Sales Invoice" },
    { doctype: "Delivery Note", label: "Create Delivery Note" },
  ],
};

const fieldsFromDocument = (doc, bootstrap) => {
  const fields = doc?.fields || {};
  return {
    customer: fields.customer || null,
    crossborder_supplier: fields.crossborder_supplier || null,
    transaction_date: fields.transaction_date || bootstrap?.transaction_date || "",
    valid_till: fields.valid_till || bootstrap?.valid_till || "",
    delivery_date: fields.delivery_date || bootstrap?.delivery_date || "",
    currency: fields.currency || bootstrap?.currency || "",
    selling_price_list: fields.selling_price_list || "",
    bank_account: fields.bank_account || "",
    company: fields.company || bootstrap?.company || "",
    notes: fields.terms || "",
    po_no: fields.po_no || "",
  };
};

const snapshot = (fields, lines) =>
  JSON.stringify({
    fields,
    lines: lines.map((line) => {
      const copy = { ...line };
      delete copy._key;
      return copy;
    }),
  });

const TradeEditorPage = ({ doctype }) => {
  const basePath = BASE_PATHS[doctype];
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id || id === "new";
  const { updateDashboardText, updatePageInfo } = useNavbar();
  const { confirm } = useModal();

  const [bootstrap, setBootstrap] = useState(null);
  const [doc, setDoc] = useState(null);
  const [fields, setFields] = useState({});
  const [lines, setLines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState("");
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [tab, setTab] = useState("details");
  const [reloadKey, setReloadKey] = useState(0);
  const [convertTarget, setConvertTarget] = useState("");

  const { reloadDesk } = useDeskDocument(doctype, doc?.name);

  const reloadAll = async () => {
    if (reloadDesk) await reloadDesk();
    setReloadKey((key) => key + 1);
  };

  useEffect(() => {
    updateDashboardText(doctype);
    updatePageInfo({ text: doctype, link: basePath });
    callGet(API.trade.bootstrap, { doctype })
      .then((response) => {
        setBootstrap(response);
        if (isNew) {
          setFields((current) => {
            const defaults = fieldsFromDocument(null, response);
            const merged = { ...defaults };
            Object.entries(current || {}).forEach(([key, value]) => {
              if (value !== "" && value !== null && value !== undefined) {
                merged[key] = value;
              }
            });
            return merged;
          });
        }
      })
      .catch((error) => notify.error(error.message));
  }, [doctype, basePath, isNew, updateDashboardText, updatePageInfo]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setSavedSnapshot("");
    callGet(API.trade.get, { doctype, name: isNew ? "" : id })
      .then((response) => {
        if (!mounted) return;
        const nextLines = linesFromDocument(response?.lines || []);
        const nextFields = fieldsFromDocument(response, bootstrap);
        setDoc(response);
        setLines(nextLines);
        setFields(nextFields);
        setSavedSnapshot(snapshot(nextFields, nextLines));
      })
      .catch((error) => {
        if (!mounted) return;
        notify.error(error.message);
        navigate(basePath);
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctype, id, isNew, reloadKey, navigate, basePath, bootstrap]);

  const readOnly = Boolean(doc?.docstatus);
  const dirty = Boolean(savedSnapshot) && snapshot(fields, lines) !== savedSnapshot;

  const applyResponse = (response) => {
    const nextLines = linesFromDocument(response?.lines || []);
    const nextFields = fieldsFromDocument(response, bootstrap);
    setDoc(response);
    setLines(nextLines);
    setFields(nextFields);
    setSavedSnapshot(snapshot(nextFields, nextLines));
  };

  const save = async () => {
    if (!fields.company) {
      notify.error("Select a company first");
      return;
    }
    if (!fields.customer) {
      notify.error("Select a customer first");
      return;
    }
    if (!lines.length) {
      notify.error("Add at least one crossborder item");
      return;
    }
    const invalid = lines.find(
      (line) => !line.crossborder_item && !String(line.item_name || "").trim(),
    );
    if (invalid) {
      notify.error("Every row needs an item");
      return;
    }

    setSaving(true);
    try {
      const response = await callPost(API.trade.save, {
        doctype,
        name: doc?.name || undefined,
        data: JSON.stringify({ ...fields, items: linesToServer(lines) }),
      });
      applyResponse(response);
      notify.success(`${doctype} saved`);
      if (!doc?.name) {
        navigate(`${basePath}/${encodeURIComponent(response.name)}`, { replace: true });
      }
      setReloadKey((key) => key + 1);
    } catch (error) {
      notify.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const submitDocument = async () => {
    if (!doc?.name) return;
    setBusy("submit");
    try {
      const response = await callPost(API.trade.submit, {
        doctype,
        name: doc.name,
      });
      applyResponse(response);
      notify.success(`${doctype} submitted`);
      setReloadKey((key) => key + 1);
    } catch (error) {
      notify.error(error.message);
    } finally {
      setBusy("");
    }
  };

  const cancelDocument = async () => {
    if (!doc?.name) return;
    const confirmed = await confirm({
      title: `Cancel ${doctype}?`,
      message: `${doc.name} will be cancelled. This cannot be undone.`,
      tone: "danger",
      confirmText: "Cancel document",
      cancelText: "Keep it",
    });
    if (!confirmed) return;
    setBusy("cancel");
    try {
      const response = await callPost(API.trade.cancel, {
        doctype,
        name: doc.name,
      });
      applyResponse(response);
      notify.success(`${doctype} cancelled`);
      setReloadKey((key) => key + 1);
    } catch (error) {
      notify.error(error.message);
    } finally {
      setBusy("");
    }
  };

  const remove = async () => {
    if (!doc?.name) return;
    const confirmed = await confirm({
      title: `Delete ${doctype}?`,
      message: `${doc.name} will be deleted permanently.`,
      tone: "danger",
      confirmText: "Delete",
    });
    if (!confirmed) return;
    try {
      await callPost(API.trade.remove, { doctype, name: doc.name });
      notify.success(`${doctype} deleted`);
      navigate(basePath);
    } catch (error) {
      notify.error(error.message);
    }
  };

  const convert = async (targetDoctype) => {
    if (!doc?.name) return;
    if (doctype === "Quotation" && doc.docstatus === 0) {
      const confirmed = await confirm({
        title: "Submit the quotation first?",
        message: `${doc.name} will be submitted before the ${targetDoctype} is created.`,
        tone: "info",
        confirmText: "Submit & continue",
      });
      if (!confirmed) return;
    }
    setConvertTarget(targetDoctype);
  };

  const handleConverted = (result) => {
    const buildPath = DETAIL_PATHS[result.doctype];
    if (buildPath) navigate(buildPath(result.name));
    else setReloadKey((key) => key + 1);
  };

  if (loading) return <Spinner label={`Loading ${doctype}`} />;

  const go = (name) => navigate(`${basePath}/${encodeURIComponent(name)}`);

  return (
    <DetailShell
      title={doc?.name || `New ${doctype}`}
      backLink={basePath}
      badges={
        <>
          <Badge tone={statusTone(doc?.fields?.status || "Draft")}>
            {doc?.fields?.status || "Draft"}
          </Badge>
          <span>{docStatusLabel(doc?.docstatus)}</span>
          {fields.customer ? (
            <DocLink doctype="Customer" name={fields.customer} />
          ) : null}
        </>
      }
      actions={
        <>
          <SendMessageButton doctype={doctype} name={doc?.name} disabled={!doc?.name} />
          <Button
            variant="secondary"
            size="sm"
            icon={ChevronLeft}
            title="Previous document"
            disabled={!doc?.neighbours?.previous}
            onClick={() => go(doc.neighbours.previous)}
          >
            Prev
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={ChevronRight}
            title="Next document"
            disabled={!doc?.neighbours?.next}
            onClick={() => go(doc.neighbours.next)}
          >
            Next
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={Printer}
            disabled={!doc?.name}
            onClick={() =>
              window.open(
                `/printview?doctype=${encodeURIComponent(doctype)}&name=${encodeURIComponent(
                  doc.name,
                )}&format=Standard`,
                "_blank",
              )
            }
          >
            Print
          </Button>
          {(NEXT_DOCUMENTS[doctype] || []).map((next) => (
            <Button
              key={next.doctype}
              variant="secondary"
              size="sm"
              icon={Copy}
              disabled={
                !doc?.name ||
                doc?.docstatus === 2 ||
                Boolean(busy) ||
                (doc?.docstatus === 0 && doctype !== "Quotation")
              }
              title={
                doc?.docstatus === 0 && doctype !== "Quotation"
                  ? `Submit the ${doctype} first`
                  : `Create a ${next.doctype} from this ${doctype}`
              }
              onClick={() => convert(next.doctype)}
            >
              {next.label}
            </Button>
          ))}
          <Button
            variant="danger"
            size="sm"
            icon={Trash2}
            disabled={!doc?.name || readOnly}
            onClick={remove}
          >
            Delete
          </Button>
          <Button size="sm" icon={Plus} onClick={() => navigate(`${basePath}/new`)}>
            New
          </Button>
          {!readOnly && dirty ? (
            <Button
              size="sm"
              icon={Save}
              onClick={save}
              disabled={saving || Boolean(busy)}
              className="order-first md:order-last"
            >
              {saving ? "Saving…" : `Save ${doctype}`}
            </Button>
          ) : null}
          {!dirty && doc?.name && doc.docstatus === 0 ? (
            <Button
              size="sm"
              icon={Send}
              onClick={submitDocument}
              disabled={Boolean(busy) || saving}
              className="order-first md:order-last"
            >
              {busy === "submit" ? "Submitting…" : `Submit ${doctype}`}
            </Button>
          ) : null}
          {doc?.docstatus === 1 ? (
            <Button
              variant="danger"
              size="sm"
              icon={XCircle}
              onClick={cancelDocument}
              disabled={busy === "cancel"}
              className="order-first md:order-last"
            >
              {busy === "cancel" ? "Cancelling…" : `Cancel ${doctype}`}
            </Button>
          ) : null}
        </>
      }
      tabs={[
        { key: "details", label: "Details" },
        { key: "items", label: "Items", count: lines.length },
      ]}
      activeTab={tab}
      onTabChange={setTab}
      sidebar={
        doc?.name ? <RightSidebar reloadData={reloadAll} /> : null
      }
      activity={
        doc?.name ? <DocumentActivity reloadData={reloadAll} /> : null
      }
    >

      {tab === "details" ? (
        <Card
          icon={FileText}
          title="Document details"
          description="Only the essentials — the rest is derived by ERPNext."
        >
          <TradeHeader
            doctype={doctype}
            fields={fields}
            onChange={setFields}
            bootstrap={bootstrap}
            readOnly={readOnly}
          />
        </Card>
      ) : (
        <Card
          icon={ListOrdered}
          title="Crossborder items"
          description="Pick items with status New, or add brand new rows — they are created automatically on save."
        >
          <TradeLines
            lines={lines}
            onChange={setLines}
            readOnly={readOnly}
            currency={fields.currency}
            company={fields.company}
            customer={fields.customer}
          />
        </Card>
      )}

      <ConvertModal
        open={Boolean(convertTarget)}
        onClose={() => setConvertTarget("")}
        sourceDoctype={doctype}
        sourceName={doc?.name}
        targetDoctype={convertTarget}
        onCreated={handleConverted}
      />
    </DetailShell>
  );
};

export default TradeEditorPage;
