import { useEffect, useState } from "react";
import { ArrowRight, FileCheck } from "lucide-react";
import { API, callGet, callPost } from "@/components/pages/common/api";
import {
  Badge,
  Button,
  Field,
  Modal,
  Spinner,
  TextInput,
} from "@/components/pages/common/ui";
import { money } from "@/components/pages/common/constants";
import { notify } from "@/utils/notify";

const DATE_FIELDS = ["transaction_date", "delivery_date", "posting_date", "due_date"];

const FIELD_LABELS = {
  transaction_date: "Transaction date",
  delivery_date: "Delivery date",
  posting_date: "Posting date",
  due_date: "Due date",
  po_no: "Customer PO number",
};

const lineTotal = (line) => Number(line.qty || 0) * Number(line.rate || 0);

/**
 * Review-and-edit dialog used for every step of the sales chain
 * (Quotation -> Sales Order -> Sales Invoice / Delivery Note).
 * Nothing is written until the user confirms.
 */
const ConvertModal = ({
  open,
  onClose,
  sourceDoctype,
  sourceName,
  targetDoctype,
  onCreated,
}) => {
  const [preview, setPreview] = useState(null);
  const [fields, setFields] = useState({});
  const [lines, setLines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !sourceName || !targetDoctype) return undefined;
    let mounted = true;
    setLoading(true);
    setPreview(null);
    callGet(API.conversion.preview, {
      source_doctype: sourceDoctype,
      source_name: sourceName,
      target_doctype: targetDoctype,
    })
      .then((response) => {
        if (!mounted) return;
        setPreview(response);
        setFields(response?.fields || {});
        setLines(response?.lines || []);
      })
      .catch((error) => {
        if (mounted) onClose?.();
        notify.error(error.message);
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, sourceDoctype, sourceName, targetDoctype]);

  const patchField = (key, value) => setFields((current) => ({ ...current, [key]: value }));

  const patchLine = (idx, patch) =>
    setLines((current) =>
      current.map((line) => (line.idx === idx ? { ...line, ...patch } : line)),
    );

  const editable = preview?.editable_fields || [];
  const total = lines.reduce((sum, line) => sum + lineTotal(line), 0);
  const currency = preview?.totals?.currency || fields.currency;

  const create = async () => {
    const invalid = lines.find((line) => Number(line.qty || 0) <= 0);
    if (invalid) {
      notify.error(`Row ${invalid.idx}: quantity must be greater than zero`);
      return;
    }
    setSaving(true);
    try {
      const result = await callPost(API.conversion.create, {
        source_doctype: sourceDoctype,
        source_name: sourceName,
        target_doctype: targetDoctype,
        submit_source: sourceDoctype === "Quotation" ? 1 : 0,
        data: JSON.stringify({
          ...fields,
          items: lines.map((line) => ({
            idx: line.idx,
            qty: Number(line.qty || 0),
            rate: Number(line.rate || 0),
            description: line.description,
          })),
        }),
      });
      notify.success(`${result.doctype} ${result.name} created`);
      onCreated?.(result);
      onClose?.();
    } catch (error) {
      notify.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      wide
      title={`Convert to ${targetDoctype}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button icon={FileCheck} onClick={create} disabled={!preview || saving}>
            {saving ? "Creating…" : `Create ${targetDoctype}`}
          </Button>
        </>
      }
    >
      {loading ? (
        <Spinner label="Preparing the document" />
      ) : preview ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
            <Badge tone="purple">{sourceDoctype}</Badge>
            <span className="font-semibold">{sourceName}</span>
            <ArrowRight size={13} />
            <Badge tone="green">{targetDoctype}</Badge>
            <span>new draft</span>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Customer">
              <TextInput
                value={preview.fields.customer_name || preview.fields.customer || ""}
                disabled
              />
            </Field>
            {editable.map((key) => (
              <Field key={key} label={FIELD_LABELS[key] || key}>
                <TextInput
                  type={DATE_FIELDS.includes(key) ? "date" : "text"}
                  value={
                    DATE_FIELDS.includes(key)
                      ? String(fields[key] || "").slice(0, 10)
                      : fields[key] || ""
                  }
                  onChange={(event) => patchField(key, event.target.value)}
                />
              </Field>
            ))}
          </div>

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
                  <tr key={line.idx} className="align-top">
                    <td className="w-48 px-2 py-2">
                      <span className="block text-xs font-semibold text-slate-800">
                        {line.item_name || line.item_code}
                      </span>
                      {line.crossborder_item ? (
                        <span className="text-[11px] text-purple-600">
                          {line.crossborder_item}
                        </span>
                      ) : null}
                    </td>
                    <td className="min-w-[12rem] px-2 py-2">
                      <TextInput
                        value={line.description || ""}
                        onChange={(event) =>
                          patchLine(line.idx, { description: event.target.value })
                        }
                      />
                    </td>
                    <td className="w-24 px-2 py-2">
                      <TextInput
                        type="number"
                        step="0.01"
                        value={line.qty ?? ""}
                        onChange={(event) => patchLine(line.idx, { qty: event.target.value })}
                      />
                    </td>
                    <td className="w-28 px-2 py-2">
                      <TextInput
                        type="number"
                        step="0.01"
                        value={line.rate ?? ""}
                        onChange={(event) => patchLine(line.idx, { rate: event.target.value })}
                      />
                    </td>
                    <td className="w-32 whitespace-nowrap px-2 py-2 text-right text-slate-700">
                      {money(lineTotal(line), currency)}
                    </td>
                  </tr>
                ))}
                {!lines.length ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-xs text-slate-400">
                      Nothing left to convert.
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

          <p className="text-[11px] text-slate-400">
            The new document is created as a draft, so it can still be edited and submitted.
          </p>
        </div>
      ) : null}
    </Modal>
  );
};

export default ConvertModal;

