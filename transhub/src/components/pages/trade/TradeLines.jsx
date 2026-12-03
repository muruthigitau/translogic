import { useState } from "react";
import { Copy, Layers, Plus, Trash2 } from "lucide-react";
import DocLink from "@/components/common/DocLink";
import { money, newKey } from "@/components/pages/common/constants";
import { Badge, Button, TextInput } from "@/components/pages/common/ui";
import ItemPickerModal from "./ItemPickerModal";

export const emptyLine = () => ({
  _key: newKey(),
  crossborder_item: null,
  item_name: "",
  description: "",
  weight: "",
  packaging_type: "",
  qty: 1,
  rate: 0,
});

export const lineFromItem = (row) => ({
  _key: newKey(),
  crossborder_item: row.name,
  item_name: row.item_name,
  description: row.description || "",
  weight: row.weight || "",
  packaging_type: row.packaging_type || "",
  qty: Number(row.quantity || 1),
  rate: Number(row.price || 0),
});

export const linesFromDocument = (lines = []) =>
  lines.map((line) => ({
    _key: line.row_name || newKey(),
    crossborder_item: line.crossborder_item || null,
    item_name: line.item_name || "",
    description: typeof line.description === "string" ? line.description : "",
    weight: line.weight || "",
    packaging_type: line.packaging_type || "",
    qty: Number(line.qty || 1),
    rate: Number(line.rate || 0),
  }));

export const linesToServer = (lines = []) =>
  lines.map((line) => ({
    crossborder_item: line.crossborder_item || undefined,
    item_name: line.item_name,
    description: line.description,
    weight: line.weight,
    packaging_type: line.packaging_type,
    qty: Number(line.qty || 0),
    rate: Number(line.rate || 0),
  }));

const TradeLines = ({ lines, onChange, readOnly, currency, company, customer }) => {
  const [pickerOpen, setPickerOpen] = useState(false);

  const update = (key, patch) =>
    onChange(lines.map((line) => (line._key === key ? { ...line, ...patch } : line)));

  const remove = (key) => onChange(lines.filter((line) => line._key !== key));

  const duplicate = (key) => {
    const index = lines.findIndex((line) => line._key === key);
    if (index < 0) return;
    const copy = { ...lines[index], _key: newKey() };
    const next = [...lines];
    next.splice(index + 1, 0, copy);
    onChange(next);
  };

  const addSelected = (items) => {
    onChange([...lines, ...items.map(lineFromItem)]);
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
          disabled={readOnly}
          onClick={() => setPickerOpen(true)}
        >
          Add existing items
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={Plus}
          disabled={readOnly}
          onClick={() => onChange([...lines, emptyLine()])}
        >
          Add new row
        </Button>
        <span className="ml-auto text-xs text-slate-500">
          {lines.length} row{lines.length === 1 ? "" : "s"}
        </span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-100">
        <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
          <thead className="bg-slate-50/80">
            <tr>
              {[
                "Item",
                "Description",
                "Weight",
                "Packaging",
                "Qty",
                "Rate",
                "Amount",
                "",
              ].map((label) => (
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
              <tr key={line._key} className="align-top">
                <td className="w-56 px-2 py-2">
                  {line.crossborder_item ? (
                    <div className="space-y-1">
                      <DocLink
                        doctype="Crossborder Item"
                        name={line.crossborder_item}
                        className="hover:no-underline"
                      >
                        <Badge tone="purple">{line.crossborder_item}</Badge>
                      </DocLink>
                      <p className="text-xs font-semibold text-slate-700">
                        {line.item_name}
                      </p>
                    </div>
                  ) : (
                    <TextInput
                      value={line.item_name}
                      placeholder="New item name"
                      disabled={readOnly}
                      onChange={(event) =>
                        update(line._key, { item_name: event.target.value })
                      }
                    />
                  )}
                </td>
                <td className="min-w-[14rem] px-2 py-2">
                  <TextInput
                    value={line.description || ""}
                    placeholder="Description"
                    disabled={readOnly}
                    onChange={(event) =>
                      update(line._key, { description: event.target.value })
                    }
                  />
                </td>
                <td className="w-24 px-2 py-2">
                  {line.crossborder_item ? (
                    <span className="text-xs text-slate-600">{line.weight || "—"}</span>
                  ) : (
                    <TextInput
                      value={line.weight || ""}
                      placeholder="120kg"
                      disabled={readOnly}
                      onChange={(event) =>
                        update(line._key, { weight: event.target.value })
                      }
                    />
                  )}
                </td>
                <td className="w-32 px-2 py-2">
                  {line.crossborder_item ? (
                    <span className="text-xs text-slate-600">
                      {line.packaging_type || "—"}
                    </span>
                  ) : (
                    <TextInput
                      value={line.packaging_type || ""}
                      placeholder="Carton"
                      disabled={readOnly}
                      onChange={(event) =>
                        update(line._key, { packaging_type: event.target.value })
                      }
                    />
                  )}
                </td>
                <td className="w-24 px-2 py-2">
                  <TextInput
                    type="number"
                    step="0.01"
                    value={line.qty ?? ""}
                    disabled={readOnly}
                    onChange={(event) => update(line._key, { qty: event.target.value })}
                  />
                </td>
                <td className="w-32 px-2 py-2">
                  <TextInput
                    type="number"
                    step="0.01"
                    value={line.rate ?? ""}
                    disabled={readOnly}
                    onChange={(event) => update(line._key, { rate: event.target.value })}
                  />
                </td>
                <td className="w-32 whitespace-nowrap px-2 py-2 text-right text-slate-700">
                  {money(Number(line.qty || 0) * Number(line.rate || 0), currency)}
                </td>
                <td className="w-20 px-2 py-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Duplicate row"
                      disabled={readOnly}
                      onClick={() => duplicate(line._key)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-purple-600"
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      type="button"
                      title="Remove row"
                      disabled={readOnly}
                      onClick={() => remove(line._key)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!lines.length ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-3 py-8 text-center text-xs text-slate-400"
                >
                  Add existing crossborder items or a new row to get started.
                </td>
              </tr>
            ) : null}
          </tbody>
          <tfoot className="bg-slate-50/60">
            <tr>
              <td
                colSpan={6}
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
        exclude={lines.map((line) => line.crossborder_item).filter(Boolean)}
      />
    </div>
  );
};

export default TradeLines;
