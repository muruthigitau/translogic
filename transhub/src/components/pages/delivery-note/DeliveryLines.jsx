import { useState } from "react";
import { Layers, Plus, Trash2 } from "lucide-react";
import { API } from "@/components/pages/common/api";
import { Badge, Button, TextInput } from "@/components/pages/common/ui";
import { money } from "@/components/pages/common/constants";
import ItemPickerModal from "@/components/pages/trade/ItemPickerModal";

export const newLine = (row) => ({
  key: `${row.crossborder_item || row.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  crossborder_item: row.crossborder_item || row.name,
  item_name: row.item_name || "",
  description: row.description || "",
  qty: Number(row.qty || row.quantity || 1),
  rate: Number(row.rate || row.price || 0),
  item_status: row.item_status || row.status || null,
  destination: row.destination || null,
  source_doctype: row.source_doctype || null,
  source_name: row.source_name || null,
  source_row: row.source_row || null,
  against_sales_order: row.against_sales_order || null,
  so_detail: row.so_detail || null,
});

const DeliveryLines = ({
  lines,
  onChange,
  readOnly,
  structureLocked,
  currency,
  company,
  customer,
  collectionPoint,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);

  const update = (key, patch) =>
    onChange(lines.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  const remove = (key) => onChange(lines.filter((line) => line.key !== key));

  const addSelected = (rows) => {
    const existing = new Set(lines.map((line) => line.crossborder_item));
    const fresh = rows
      .filter((row) => !existing.has(row.name))
      .map((row) => newLine({ ...row, destination: row.destination || collectionPoint }));
    onChange([...lines, ...fresh]);
  };

  const total = lines.reduce(
    (sum, line) => sum + Number(line.qty || 0) * Number(line.rate || 0),
    0,
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          icon={Layers}
          disabled={readOnly || structureLocked || !customer || !collectionPoint}
          onClick={() => setPickerOpen(true)}
        >
          Add items
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={Plus}
          disabled={readOnly || structureLocked}
          onClick={() => onChange([...lines, newLine({ qty: 1, rate: 0 })])}
        >
          Add blank row
        </Button>
        <span className="ml-auto text-xs text-slate-500">
          {lines.length} item{lines.length === 1 ? "" : "s"}
        </span>
      </div>


      <div className="overflow-x-auto rounded-xl border border-slate-100">
        <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
          <thead className="bg-slate-50/80">
            <tr>
              {["Item", "Description", "Qty", "Rate", "Amount", ""].map((label) => (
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
              <tr key={line.key} className="align-top">
                <td className="w-56 px-2 py-2">
                  {line.crossborder_item ? (
                    <div className="space-y-1">
                      <Badge tone="purple">{line.crossborder_item}</Badge>
                      <p className="text-xs font-semibold text-slate-700">{line.item_name}</p>
                      <p className="text-[11px] text-slate-400">
                        {[line.item_status, line.destination].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  ) : (
                    <TextInput
                      value={line.item_name || ""}
                      placeholder="Item name"
                      disabled={readOnly}
                      onChange={(event) => update(line.key, { item_name: event.target.value })}
                    />
                  )}
                </td>
                <td className="min-w-[12rem] px-2 py-2">
                  <TextInput
                    value={line.description || ""}
                    disabled={readOnly}
                    onChange={(event) => update(line.key, { description: event.target.value })}
                  />
                </td>
                <td className="w-24 px-2 py-2">
                  <TextInput
                    type="number"
                    step="0.01"
                    value={line.qty ?? ""}
                    disabled={readOnly}
                    onChange={(event) => update(line.key, { qty: event.target.value })}
                  />
                </td>
                <td className="w-28 px-2 py-2">
                  <TextInput
                    type="number"
                    step="0.01"
                    value={line.rate ?? ""}
                    disabled={readOnly}
                    onChange={(event) => update(line.key, { rate: event.target.value })}
                  />
                </td>
                <td className="w-32 whitespace-nowrap px-2 py-2 text-right text-slate-700">
                  {money(Number(line.qty || 0) * Number(line.rate || 0), currency)}
                </td>
                <td className="w-10 px-2 py-2">
                  <button
                    type="button"
                    title={structureLocked ? "Items are fixed once saved" : "Remove"}
                    disabled={readOnly || structureLocked}
                    onClick={() => remove(line.key)}
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {!lines.length ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-xs text-slate-400">
                  Pull items from an invoice or order, or add the ones waiting at the collection point.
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
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      <ItemPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={addSelected}
        company={company}
        customer={customer}
        destination={collectionPoint}
        status="Ready For Collection"
        method={API.delivery.searchItems}
        title="Add items ready for collection"
        hint="Select a customer and a collection point first."
      />
    </div>
  );
};

export default DeliveryLines;
