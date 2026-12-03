import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  CreditCard,
  FileText,
  ListOrdered,
  Printer,
  Save,
  Send,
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
import { Badge, Button, Card, Spinner, TextInput } from "@/components/pages/common/ui";
import DocumentActivity from "@/components/form/DocumentActivity";
import RightSidebar from "@/components/form/RightSidebar";
import ConvertModal from "@/components/pages/trade/ConvertModal";
import {
  docStatusLabel,
  money,
  shortDate,
  statusTone,
} from "@/components/pages/common/constants";
import { notify } from "@/utils/notify";

const BASE_PATH = "/sales-invoice";

const fieldsFromDocument = (doc) => ({
  posting_date: doc?.fields?.posting_date || "",
  due_date: doc?.fields?.due_date || "",
  po_no: doc?.fields?.po_no || "",
  remarks: doc?.fields?.remarks || "",
});

const linesFromDocument = (doc) =>
  (doc?.lines || []).map((line) => ({
    ...line,
    qty: Number(line.qty || 0),
    rate: Number(line.rate || 0),
  }));

const snapshot = (fields, lines) =>
  JSON.stringify({
    fields,
    lines: lines.map((line) => [line.row_name, line.qty, line.rate, line.description]),
  });

const SalesInvoiceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { updateDashboardText, updatePageInfo } = useNavbar();
  const { confirm } = useModal();

  const [doc, setDoc] = useState(null);
  const [fields, setFields] = useState({});
  const [lines, setLines] = useState([]);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [tab, setTab] = useState("details");
  const [convertTarget, setConvertTarget] = useState("");

  const { reloadDesk } = useDeskDocument("Sales Invoice", id);

  const applyResponse = (response) => {
    const nextFields = fieldsFromDocument(response);
    const nextLines = linesFromDocument(response);
    setDoc(response);
    setFields(nextFields);
    setLines(nextLines);
    setSavedSnapshot(snapshot(nextFields, nextLines));
  };

  useEffect(() => {
    updateDashboardText("Sales Invoice");
    updatePageInfo({ text: "Sales Invoice", link: BASE_PATH });
    if (id === "new") {
      // Invoices are normally raised from an order; ad-hoc ones use the desk form.
      navigate("/app/Sales Invoice/new", { replace: true });
      return;
    }
    setLoading(true);
    callGet(API.salesInvoice.get, { name: id })
      .then(applyResponse)
      .catch((error) => {
        notify.error(error.message);
        navigate(BASE_PATH);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const readOnly = Boolean(doc?.docstatus);
  const dirty = Boolean(savedSnapshot) && snapshot(fields, lines) !== savedSnapshot;
  const currency = doc?.fields?.currency;

  const patchLine = (rowName, patch) =>
    setLines((current) =>
      current.map((line) => (line.row_name === rowName ? { ...line, ...patch } : line)),
    );

  const save = async () => {
    setBusy("save");
    try {
      const response = await callPost(API.salesInvoice.save, {
        name: id,
        data: JSON.stringify({
          ...fields,
          items: lines.map((line) => ({
            row_name: line.row_name,
            qty: line.qty,
            rate: line.rate,
            description: line.description,
          })),
        }),
      });
      applyResponse(response);
      notify.success("Sales Invoice saved");
      await reloadDesk?.();
    } catch (error) {
      notify.error(error.message);
    } finally {
      setBusy("");
    }
  };

  const runAction = async (action, method, prompt) => {
    if (prompt) {
      const confirmed = await confirm({
        title: prompt.title,
        message: prompt.message,
        tone: action === "cancel" ? "danger" : "primary",
        confirmText: prompt.confirmText,
      });
      if (!confirmed) return;
    }
    setBusy(action);
    try {
      const response = await callPost(method, { name: id });
      applyResponse(response);
      notify.success(`Sales Invoice ${action === "submit" ? "submitted" : "cancelled"}`);
      await reloadDesk?.();
    } catch (error) {
      notify.error(error.message);
    } finally {
      setBusy("");
    }
  };

  const remove = async () => {
    const confirmed = await confirm({
      title: "Delete Sales Invoice?",
      message: `${id} will be deleted permanently.`,
      tone: "danger",
      confirmText: "Delete invoice",
    });
    if (!confirmed) return;
    try {
      await callPost(API.salesInvoice.remove, { name: id });
      notify.success("Sales Invoice deleted");
      navigate(BASE_PATH);
    } catch (error) {
      notify.error(error.message);
    }
  };


  if (loading) return <Spinner label="Loading Sales Invoice" />;

  const total = lines.reduce((sum, line) => sum + Number(line.qty) * Number(line.rate), 0);

  return (
    <DetailShell
      title={doc?.name || id}
      backLink={BASE_PATH}
      badges={
        <>
          <Badge tone={statusTone(doc?.fields?.status)}>{doc?.fields?.status || "Draft"}</Badge>
          <span>{docStatusLabel(doc?.docstatus)}</span>
          {doc?.fields?.customer ? (
            <DocLink doctype="Customer" name={doc.fields.customer} />
          ) : null}
          {doc?.fields?.company ? <span>{doc.fields.company}</span> : null}
        </>
      }
      actions={
        <>
          <SendMessageButton doctype="Sales Invoice" name={doc?.name} disabled={!doc?.name} />
          <Button
            variant="secondary"
            size="sm"
            icon={Printer}
            onClick={() =>
              window.open(
                `/printview?doctype=Sales%20Invoice&name=${encodeURIComponent(
                  doc.name,
                )}&format=Standard`,
                "_blank",
              )
            }
          >
            Print
          </Button>
          {doc?.docstatus === 1 ? (
            <Button
              variant="secondary"
              size="sm"
              icon={Truck}
              disabled={Boolean(busy)}
              onClick={() => setConvertTarget("Delivery Note")}
            >
              Create Delivery Note
            </Button>
          ) : null}
          {doc?.docstatus === 1 && Number(doc.fields.outstanding_amount) > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              icon={CreditCard}
              onClick={() =>
                navigate(
                  `/payment-entry/new?customer=${encodeURIComponent(
                    doc.fields.customer,
                  )}&invoice=${encodeURIComponent(doc.name)}&amount=${encodeURIComponent(
                    doc.fields.outstanding_amount,
                  )}`,
                )
              }
            >
              Create Payment Entry
            </Button>
          ) : null}
          {!readOnly && dirty ? (
            <Button size="sm" icon={Save} onClick={save} disabled={Boolean(busy)}>
              {busy === "save" ? "Saving…" : "Save"}
            </Button>
          ) : null}
          {doc?.docstatus === 0 ? (
            <Button
              size="sm"
              icon={Send}
              disabled={Boolean(busy) || dirty}
              onClick={() =>
                runAction("submit", API.salesInvoice.submit, {
                  title: "Submit Sales Invoice?",
                  message: `${doc.name} will be submitted and posted to the ledger.`,
                  confirmText: "Submit invoice",
                })
              }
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
              onClick={() =>
                runAction("cancel", API.salesInvoice.cancel, {
                  title: "Cancel Sales Invoice?",
                  message: `${doc.name} will be cancelled. This cannot be undone.`,
                  confirmText: "Cancel invoice",
                })
              }
            >
              {busy === "cancel" ? "Cancelling…" : "Cancel"}
            </Button>
          ) : null}
          {doc?.docstatus === 0 ? (
            <Button variant="danger" size="sm" onClick={remove} disabled={Boolean(busy)}>
              Delete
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
        <>
          <InvoiceFlow doc={doc} />
          <RightSidebar reloadData={async () => reloadDesk?.()} />
        </>
      }
      activity={<DocumentActivity reloadData={async () => reloadDesk?.()} />}
    >

      {tab === "details" ? (
        <Card icon={FileText} title="Invoice details" description="Only a draft can be edited.">
          <fieldset disabled={readOnly} className="grid gap-3 md:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Posting date
              </span>
              <TextInput
                type="date"
                value={String(fields.posting_date || "").slice(0, 10)}
                onChange={(event) =>
                  setFields((current) => ({ ...current, posting_date: event.target.value }))
                }
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Due date
              </span>
              <TextInput
                type="date"
                value={String(fields.due_date || "").slice(0, 10)}
                onChange={(event) =>
                  setFields((current) => ({ ...current, due_date: event.target.value }))
                }
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Customer PO number
              </span>
              <TextInput
                value={fields.po_no || ""}
                onChange={(event) =>
                  setFields((current) => ({ ...current, po_no: event.target.value }))
                }
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Remarks
              </span>
              <TextInput
                value={fields.remarks || ""}
                onChange={(event) =>
                  setFields((current) => ({ ...current, remarks: event.target.value }))
                }
              />
            </label>
          </fieldset>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Summary label="Grand total" value={money(doc?.fields?.grand_total, currency)} />
            <Summary label="Paid" value={money(doc?.fields?.paid_amount, currency)} />
            <Summary
              label="Outstanding"
              value={money(doc?.fields?.outstanding_amount, currency)}
            />
          </div>
        </Card>
      ) : null}

      {tab === "items" ? (
        <Card
          icon={ListOrdered}
          title="Items"
          description="Crossborder items on this invoice — quantities and rates stay editable while it is a draft."
        >
          <div className="overflow-x-auto rounded-xl border border-slate-100">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50/80">
                <tr>
                  {["Item", "Description", "Qty", "Rate", "Amount"].map((label) => (
                    <th
                      key={label}
                      className="whitespace-nowrap px-2 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-500"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {lines.map((line) => (
                  <tr key={line.row_name} className="align-top">
                    <td className="w-48 px-2 py-2">
                      <span className="block text-xs font-semibold text-slate-800">
                        {line.item_name || line.item_code}
                      </span>
                      {line.crossborder_item ? (
                        <DocLink
                          doctype="Crossborder Item"
                          name={line.crossborder_item}
                          className="text-[11px]"
                        />
                      ) : null}
                    </td>
                    <td className="min-w-[12rem] px-2 py-2">
                      <TextInput
                        value={line.description || ""}
                        disabled={readOnly}
                        onChange={(event) =>
                          patchLine(line.row_name, { description: event.target.value })
                        }
                      />
                    </td>
                    <td className="w-24 px-2 py-2">
                      <TextInput
                        type="number"
                        step="0.01"
                        value={line.qty ?? ""}
                        disabled={readOnly}
                        onChange={(event) =>
                          patchLine(line.row_name, { qty: event.target.value })
                        }
                      />
                    </td>
                    <td className="w-28 px-2 py-2">
                      <TextInput
                        type="number"
                        step="0.01"
                        value={line.rate ?? ""}
                        disabled={readOnly}
                        onChange={(event) =>
                          patchLine(line.row_name, { rate: event.target.value })
                        }
                      />
                    </td>
                    <td className="w-32 whitespace-nowrap px-2 py-2 text-right text-slate-700">
                      {money(Number(line.qty) * Number(line.rate), currency)}
                    </td>
                  </tr>
                ))}
                {!lines.length ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-xs text-slate-400">
                      This invoice has no items.
                    </td>
                  </tr>
                ) : null}
              </tbody>
              <tfoot className="bg-slate-50/60">
                <tr>
                  <td
                    colSpan={4}
                    className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-500"
                  >
                    Total
                  </td>
                  <td className="px-3 py-2 text-right text-sm font-bold text-slate-800">
                    {money(total, currency)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>
      ) : null}

      <ConvertModal
        open={Boolean(convertTarget)}
        onClose={() => setConvertTarget("")}
        sourceDoctype="Sales Invoice"
        sourceName={doc?.name}
        targetDoctype={convertTarget}
        onCreated={(result) => navigate(`/app/Delivery Note/${encodeURIComponent(result.name)}`)}
      />
    </DetailShell>
  );
};

const Summary = ({ label, value }) => (
  <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2">
    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
    <p className="text-sm font-bold text-slate-800">{value}</p>
  </div>
);

const FlowLink = ({ to, children }) => (
  <Link
    to={to}
    className="inline-flex items-center rounded-full bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700 hover:bg-purple-100"
  >
    {children}
  </Link>
);

const InvoiceFlow = ({ doc }) => {
  const links = doc?.links || {};
  const salesOrders = links.sales_orders || [];
  const deliveryNotes = links.delivery_notes || [];
  const paymentEntries = links.payment_entries || [];

  return (
    <Card icon={FileText} title="Document flow">
      <div className="space-y-3 text-xs text-slate-600">
        <p>
          Posted on <span className="font-semibold">{shortDate(doc?.fields?.posting_date)}</span>
          {doc?.fields?.due_date ? (
            <>
              {" · due "}
              <span className="font-semibold">{shortDate(doc?.fields?.due_date)}</span>
            </>
          ) : null}
        </p>
        {salesOrders.length ? (
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Sales Order
            </p>
            <div className="flex flex-wrap gap-1">
              {salesOrders.map((name) => (
                <FlowLink key={name} to={`/sales-order/${encodeURIComponent(name)}`}>
                  {name}
                </FlowLink>
              ))}
            </div>
          </div>
        ) : null}
        {deliveryNotes.length ? (
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Delivery Notes
            </p>
            <div className="flex flex-wrap gap-1">
              {deliveryNotes.map((name) => (
                <FlowLink key={name} to={`/delivery-note/${encodeURIComponent(name)}`}>
                  {name}
                </FlowLink>
              ))}
            </div>
          </div>
        ) : null}
        {paymentEntries.length ? (
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Payments
            </p>
            <div className="flex flex-wrap gap-1">
              {paymentEntries.map((name) => (
                <FlowLink key={name} to={`/payment-entry/${encodeURIComponent(name)}`}>
                  {name}
                </FlowLink>
              ))}
            </div>
          </div>
        ) : null}
        {!salesOrders.length && !deliveryNotes.length && !paymentEntries.length ? (
          <p className="text-slate-400">No linked documents yet.</p>
        ) : null}
      </div>
    </Card>
  );
};

export default SalesInvoiceDetail;

