import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ClipboardCheck,
  ListOrdered,
  Plus,
  Printer,
  Save,
  ScanLine,
  Send,
  Trash2,
  Truck,
  XCircle,
} from "lucide-react";
import { useNavbar } from "@/contexts/NavbarContext";
import { useModal } from "@/contexts/ModalContext";
import DocLink from "@/components/common/DocLink";
import SendMessageButton from "@/components/pages/communication/SendMessageButton";
import { API, callGet, callPost } from "@/components/pages/common/api";
import DetailShell from "@/components/pages/common/DetailShell";
import useDeskDocument from "@/components/pages/common/useDeskDocument";
import { Badge, Button, Card, Spinner } from "@/components/pages/common/ui";
import DocumentActivity from "@/components/form/DocumentActivity";
import RightSidebar from "@/components/form/RightSidebar";
import {
  docStatusLabel,
  shortDate,
  statusTone,
} from "@/components/pages/common/constants";
import { notify } from "@/utils/notify";
import ScanPad from "@/components/common/scanner/ScanPad";
import DeliverySourcePicker from "./DeliverySourcePicker";
import DeliveryLines, { newLine } from "./DeliveryLines";

const BASE_PATH = "/delivery-note";
const DELIVERY_STATUS = "Ready For Collection";

const emptyFields = {
  customer: "",
  company: "",
  posting_date: "",
  collection_point: "",
  remarks: "",
};

const fieldsFromDocument = (doc, bootstrap) => ({
  customer: doc?.fields?.customer || "",
  company: doc?.fields?.company || bootstrap?.company || "",
  posting_date: doc?.fields?.posting_date || bootstrap?.posting_date || "",
  collection_point:
    (doc?.lines || []).find((row) => row.destination)?.destination ||
    bootstrap?.collection_point ||
    "",
  remarks: doc?.fields?.remarks || "",
});

const linesFromDocument = (doc) =>
  (doc?.lines || []).map((row) => ({
    key: row.row_name,
    row_name: row.row_name,
    crossborder_item: row.crossborder_item,
    item_name: row.item_name,
    description: row.description || "",
    qty: Number(row.qty || 0),
    item_status: row.item_status,
    destination: row.destination,
    source_doctype: row.against_sales_invoice
      ? "Sales Invoice"
      : row.against_sales_order
        ? "Sales Order"
        : null,
    source_name: row.against_sales_invoice || row.against_sales_order || null,
    source_row: null,
  }));

const snapshot = (fields, lines) =>
  JSON.stringify({
    fields,
    lines: lines.map((line) => [
      line.row_name || line.key,
      line.crossborder_item,
      line.qty,
      line.rate,
      line.description,
    ]),
  });

const DeliveryNoteDetail = () => {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const navigate = useNavigate();
  const { updateDashboardText, updatePageInfo } = useNavbar();
  const { confirm } = useModal();

  const [bootstrap, setBootstrap] = useState(null);
  const [doc, setDoc] = useState(null);
  const [fields, setFields] = useState(emptyFields);
  const [lines, setLines] = useState([]);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [tab, setTab] = useState("details");

  const [sourceType, setSourceType] = useState("Sales Invoice");
  const [sources, setSources] = useState([]);
  const [sourceName, setSourceName] = useState("");
  const [sourcesLoading, setSourcesLoading] = useState(false);
  const [addingSource, setAddingSource] = useState(false);

  const { reloadDesk } = useDeskDocument("Delivery Note", isNew ? null : id);

  const readOnly = Boolean(doc?.docstatus);
  const dirty = Boolean(savedSnapshot) && snapshot(fields, lines) !== savedSnapshot;


  const applyResponse = (response) => {
    const nextFields = fieldsFromDocument(response, bootstrap);
    const nextLines = linesFromDocument(response);
    setDoc(response);
    setFields(nextFields);
    setLines(nextLines);
    setSavedSnapshot(snapshot(nextFields, nextLines));
  };

  useEffect(() => {
    updateDashboardText("Delivery Note");
    updatePageInfo({ text: "Delivery Note", link: BASE_PATH });

    let mounted = true;
    setLoading(true);
    Promise.all([
      callGet(API.delivery.bootstrap),
      isNew ? Promise.resolve(null) : callGet(API.delivery.get, { name: id }),
    ])
      .then(([options, document]) => {
        if (!mounted) return;
        setBootstrap(options);
        if (document) {
          setDoc(document);
          const nextFields = fieldsFromDocument(document, options);
          const nextLines = linesFromDocument(document);
          setFields(nextFields);
          setLines(nextLines);
          setSavedSnapshot(snapshot(nextFields, nextLines));
        } else {
          const defaults = options?.company_defaults?.[options.company] || {};
          const initial = {
            ...emptyFields,
            company: options?.company || "",
            posting_date: options?.posting_date || "",
            collection_point: options?.collection_point || defaults.destination || "",
          };
          setFields(initial);
          setSavedSnapshot(snapshot(initial, []));
        }
      })
      .catch((error) => {
        notify.error(error);
        if (!isNew) navigate(BASE_PATH);
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew]);

  const canPickSource = Boolean(fields.customer && fields.collection_point);

  useEffect(() => {
    if (!isNew || !canPickSource) {
      setSources([]);
      setSourceName("");
      return undefined;
    }
    let mounted = true;
    setSourcesLoading(true);
    const timer = setTimeout(() => {
      callGet(API.delivery.sources, {
        customer: fields.customer,
        company: fields.company || undefined,
        source_type: sourceType,
      })
        .then((rows) => {
          if (!mounted) return;
          setSources(rows || []);
          setSourceName("");
        })
        .catch((error) => mounted && notify.error(error))
        .finally(() => mounted && setSourcesLoading(false));
    }, 250);
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew, canPickSource, fields.customer, fields.company, sourceType]);

  const patch = (key, value) =>
    setFields((current) => {
      if (key === "company") {
        const defaults = bootstrap?.company_defaults?.[value] || {};
        return {
          ...current,
          company: value,
          collection_point: defaults.destination || current.collection_point,
        };
      }
      if (key === "customer") {
        setLines([]);
        setSourceName("");
      }
      return { ...current, [key]: value };
    });

  const totalQty = useMemo(
    () => lines.reduce((sum, line) => sum + Number(line.qty || 0), 0),
    [lines],
  );

  const addFromSource = async () => {
    if (!sourceName) return;
    setAddingSource(true);
    try {
      const response = await callGet(API.delivery.sourceItems, {
        source_doctype: sourceType,
        source_name: sourceName,
      });
      const existing = new Set(lines.map((line) => line.crossborder_item));
      const fresh = [];
      const rejected = [];
      (response?.lines || []).forEach((row) => {
        if (existing.has(row.crossborder_item)) return;
        const atPoint =
          !fields.collection_point || !row.destination || row.destination === fields.collection_point;
        if (!atPoint) {
          rejected.push(`${row.crossborder_item} (at ${row.destination})`);
          return;
        }
        if (row.status && row.status !== DELIVERY_STATUS) {
          rejected.push(`${row.crossborder_item} (${row.status})`);
          return;
        }
        existing.add(row.crossborder_item);
        fresh.push(newLine({ ...row, destination: row.destination || fields.collection_point }));
      });

      if (fresh.length) {
        setLines((current) => [...current, ...fresh]);
        notify.success(`${fresh.length} item(s) added from ${sourceName}`);
      }
      if (rejected.length) {
        notify.warning(
          `Not added because they are not ready at ${fields.collection_point}: ${rejected.join(", ")}`,
          { title: "Some items were skipped" },
        );
      }
      if (!fresh.length && !rejected.length) {
        notify.info("Every item on that document is already on this delivery note.");
      }
    } catch (error) {
      notify.error(error);
    } finally {
      setAddingSource(false);
    }
  };

  const payloadLines = (rows = lines) =>
    rows.map((line) => ({
      row_name: line.row_name,
      crossborder_item: line.crossborder_item,
      qty: Number(line.qty || 0),
      description: line.description,
      source_doctype: line.source_doctype,
      source_name: line.source_name,
      source_row: line.source_row,
      against_sales_order: line.against_sales_order,
      so_detail: line.so_detail,
    }));

  const validate = () => {
    if (!fields.customer) {
      notify.error("Select a customer");
      return false;
    }
    if (!fields.company) {
      notify.error("Select a company");
      return false;
    }
    if (!fields.collection_point) {
      notify.error("Select the collection point");
      return false;
    }
    if (!lines.length) {
      notify.error("Add at least one item");
      return false;
    }
    const invalid = lines.find((line) => !line.crossborder_item);
    if (invalid) {
      notify.error("Every row must be a crossborder item picked at the collection point");
      return false;
    }
    const zeroQty = lines.find((line) => Number(line.qty || 0) <= 0);
    if (zeroQty) {
      notify.error(`Quantity must be greater than zero for ${zeroQty.crossborder_item}`);
      return false;
    }
    return true;
  };

  const create = async () => {
    if (!validate()) return;
    setBusy("create");
    try {
      const response = await callPost(API.delivery.create, {
        data: JSON.stringify({ ...fields, items: payloadLines() }),
      });
      applyResponse(response);
      notify.success(`Delivery Note ${response.name} created`);
      navigate(`${BASE_PATH}/${encodeURIComponent(response.name)}`, { replace: true });
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy("");
    }
  };

  const save = async () => {
    if (!doc?.name) return create();
    setBusy("save");
    try {
      const response = await callPost(API.delivery.save, {
        name: doc.name,
        data: JSON.stringify({
          posting_date: fields.posting_date,
          remarks: fields.remarks,
          items: payloadLines(),
        }),
      });
      applyResponse(response);
      notify.success("Delivery Note saved");
      await reloadDesk?.();
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy("");
    }
  };

  const scanItem = async (code) => {
    if (!fields.customer) throw new Error("Choose the customer first.");
    if (!fields.collection_point) throw new Error("Choose the collection point first.");

    const response = await callPost(API.delivery.scanItem, {
      code,
      customer: fields.customer,
      company: fields.company,
      collection_point: fields.collection_point,
      exclude: JSON.stringify(lines.map((line) => line.crossborder_item).filter(Boolean)),
    });

    const row = response?.item;
    if (!row?.crossborder_item) throw new Error("That code did not match a deliverable item.");

    const nextLines = [
      ...lines,
      newLine({ ...row, destination: row.destination || fields.collection_point }),
    ];
    setLines(nextLines);

    // A saved note keeps up with the scanner; a brand new one is created from the
    // button once the user is happy with the list.
    if (doc?.name) {
      const saved = await callPost(API.delivery.save, {
        name: doc.name,
        data: JSON.stringify({
          posting_date: fields.posting_date,
          remarks: fields.remarks,
          items: payloadLines(nextLines),
        }),
      });
      applyResponse(saved);
      await reloadDesk?.();
    }

    return {
      tone: "success",
      code: row.crossborder_item,
      message: `${row.item_name || "Item"} added`,
    };
  };

  const submit = async () => {
    if (!doc?.name) return;
    setBusy("submit");
    try {
      const check = await callPost(API.delivery.check, {
        name: doc.name,
        collection_point: fields.collection_point,
      });

      if ((check?.errors || []).length) {
        notify.dialog(check.errors.map((error) => `• ${error}`).join("<br>"), {
          title: "This delivery note cannot be submitted",
          tone: "error",
        });
        return;
      }

      let ignoreWarnings = 0;
      if ((check?.warnings || []).length) {
        const proceed = await confirm({
          title: "Some items are still waiting",
          message: check.warnings.join("\n\n"),
          tone: "warning",
          confirmText: "Submit anyway",
          cancelText: "Go back",
        });
        if (!proceed) return;
        ignoreWarnings = 1;
      }

      const response = await callPost(API.delivery.submit, {
        name: doc.name,
        collection_point: fields.collection_point,
        ignore_warnings: ignoreWarnings,
      });

      if (response?.submitted === false) {
        notify.warning((response.warnings || []).join("\n\n"), { title: "Still waiting" });
        return;
      }

      applyResponse(response);
      notify.success(`${doc.name} submitted`);
      await reloadDesk?.();
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy("");
    }
  };

  const cancelDocument = async () => {
    if (!doc?.name) return;
    const confirmed = await confirm({
      title: "Cancel Delivery Note?",
      message: `${doc.name} will be cancelled. This cannot be undone.`,
      tone: "danger",
      confirmText: "Cancel delivery note",
    });
    if (!confirmed) return;
    setBusy("cancel");
    try {
      const response = await callPost(API.delivery.cancel, { name: doc.name });
      applyResponse(response);
      notify.success("Delivery Note cancelled");
      await reloadDesk?.();
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy("");
    }
  };

  const remove = async () => {
    if (!doc?.name) return;
    const confirmed = await confirm({
      title: "Delete Delivery Note?",
      message: `${doc.name} will be deleted permanently.`,
      tone: "danger",
      confirmText: "Delete",
    });
    if (!confirmed) return;
    try {
      await callPost(API.delivery.remove, { name: doc.name });
      notify.success("Delivery Note deleted");
      navigate(BASE_PATH);
    } catch (error) {
      notify.error(error);
    }
  };

  if (loading) return <Spinner label="Loading Delivery Note" />;

  return (
    <DetailShell
      title={doc?.name || "New Delivery Note"}
      backLink={BASE_PATH}
      badges={
        <>
          <Badge tone={statusTone(doc?.fields?.status)}>{doc?.fields?.status || "Draft"}</Badge>
          <span>{docStatusLabel(doc?.docstatus)}</span>
          {fields.customer ? (
            <DocLink doctype="Customer" name={fields.customer} />
          ) : null}
          {fields.collection_point ? (
            <Badge tone="purple">at {fields.collection_point}</Badge>
          ) : null}
          {lines.length ? (
            <span>
              {lines.length} item{lines.length === 1 ? "" : "s"}
            </span>
          ) : null}
        </>
      }
      actions={
        <>
          <SendMessageButton doctype="Delivery Note" name={doc?.name} disabled={!doc?.name} />
          <Button
            variant="secondary"
            size="sm"
            icon={Printer}
            disabled={!doc?.name}
            onClick={() =>
              window.open(
                `/printview?doctype=Delivery%20Note&name=${encodeURIComponent(
                  doc.name,
                )}&format=Standard`,
                "_blank",
              )
            }
          >
            Print
          </Button>
          <Button size="sm" icon={Plus} onClick={() => navigate(`${BASE_PATH}/new`)}>
            New
          </Button>
          {!readOnly && dirty ? (
            <Button size="sm" icon={Save} onClick={save} disabled={Boolean(busy)}>
              {busy === "create" ? "Creating…" : busy === "save" ? "Saving…" : "Save"}
            </Button>
          ) : null}
          {!readOnly && !doc?.name && lines.length ? (
            <Button size="sm" icon={Truck} onClick={create} disabled={Boolean(busy)}>
              {busy === "create" ? "Creating…" : "Create Delivery Note"}
            </Button>
          ) : null}
          {doc?.docstatus === 0 ? (
            <Button
              variant="success"
              size="sm"
              icon={Send}
              disabled={Boolean(busy) || dirty}
              title={dirty ? "Save your changes first" : "Validate and submit"}
              onClick={submit}
            >
              {busy === "submit" ? "Submitting…" : "Submit"}
            </Button>
          ) : null}
          {doc?.docstatus === 1 ? (
            <Button
              variant="danger"
              size="sm"
              icon={XCircle}
              disabled={busy === "cancel"}
              onClick={cancelDocument}
            >
              {busy === "cancel" ? "Cancelling…" : "Cancel"}
            </Button>
          ) : null}
          {doc?.docstatus === 0 ? (
            <Button variant="danger" size="sm" icon={Trash2} onClick={remove} disabled={Boolean(busy)}>
              Delete
            </Button>
          ) : null}
        </>
      }
      tabs={[
        { key: "details", label: "Delivery" },
        { key: "items", label: "Items", count: lines.length },
      ]}
      activeTab={tab}
      onTabChange={setTab}
      sidebar={
        doc?.name ? (
          <>
            <Card icon={ClipboardCheck} title="Checks before submit">
              <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
                <li>Every item must be {DELIVERY_STATUS}.</li>
                <li>Every item must sit at {fields.collection_point || "the collection point"}.</li>
                <li>Items still waiting at the same place will be flagged.</li>
              </ul>
              {doc?.permissions ? (
                <p className="mt-3 text-[11px] text-slate-400">
                  You {doc.permissions.submit ? "can" : "cannot"} submit this delivery note.
                </p>
              ) : null}
            </Card>
            <RightSidebar reloadData={async () => reloadDesk?.()} />
          </>
        ) : null
      }
      activity={doc?.name ? <DocumentActivity reloadData={async () => reloadDesk?.()} /> : null}
    >
      {!readOnly ? (
        <Card
          icon={ScanLine}
          title="Scan items into this note"
          description="The handheld scanner and the camera both add the item straight to the list — it stays a draft until you submit."
        >
          <ScanPad
            label="Scan item for delivery"
            hint="Any QR code, barcode or tracking link containing the item code works."
            disabled={!fields.customer || !fields.collection_point}
            disabledReason="Choose the customer and collection point first"
            onScan={scanItem}
            extraActions={
              fields.collection_point ? (
                <Badge tone="purple">at {fields.collection_point}</Badge>
              ) : null
            }
          />
        </Card>
      ) : null}

      {tab === "details" ? (
        <Card
          icon={Truck}
          title="Delivery details"
          description="Choose the customer and the collection point, then pull or add items."
        >
          <DeliverySourcePicker
            fields={fields}
            patch={patch}
            bootstrap={bootstrap}
            readOnly={readOnly}
            sourceType={sourceType}
            onSourceTypeChange={(value) => {
              setSourceType(value);
              setSourceName("");
            }}
            sourceName={sourceName}
            onSourceNameChange={setSourceName}
            sources={sources}
            sourcesLoading={sourcesLoading}
            onAddSource={addFromSource}
            addingSource={addingSource}
            canPickSource={canPickSource}
          />
        </Card>
      ) : (
        <Card
          icon={ListOrdered}
          title="Items for collection"
          description="Pull items from an invoice or order, add the ones waiting at the collection point, or remove a line — all while this note is a draft."
          actions={
            <Badge tone="slate">
              {shortDate(fields.posting_date)} · qty {totalQty}
            </Badge>
          }
        >
          <DeliveryLines
            lines={lines}
            onChange={setLines}
            readOnly={readOnly}
            company={fields.company}
            customer={fields.customer}
            collectionPoint={fields.collection_point}
          />
        </Card>
      )}
    </DetailShell>
  );
};

export default DeliveryNoteDetail;

