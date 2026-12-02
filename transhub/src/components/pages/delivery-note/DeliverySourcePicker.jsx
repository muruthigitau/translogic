import { Download, FileText, Search } from "lucide-react";
import { Badge, Button, Field, Select, Spinner, TextInput } from "@/components/pages/common/ui";
import { money, shortDate } from "@/components/pages/common/constants";
import PartyPicker from "@/components/pages/party/PartyPicker";

/**
 * Header of the delivery flow: who collects, from which collection point, and
 * optionally which invoice/order the items come from.
 */
const DeliverySourcePicker = ({
  fields,
  patch,
  bootstrap,
  readOnly,
  sourceType,
  onSourceTypeChange,
  sourceName,
  onSourceNameChange,
  sources,
  sourcesLoading,
  onAddSource,
  addingSource,
  canPickSource,
}) => {
  const collectionPoints = bootstrap?.locations || [];
  const sourceCurrency =
    sources.find((row) => row.name === sourceName)?.currency || fields.currency;

  return (
    <div className="space-y-4">
      <fieldset disabled={readOnly} className="grid gap-3 md:grid-cols-2">
        <PartyPicker
          doctype="Customer"
          label="Customer"
          required
          disabled={readOnly}
          value={fields.customer || ""}
          onChange={({ name }) => patch("customer", name)}
        />

        <Field label="Collection point" required hint="Defaults from TransLogic Settings; change it to collect elsewhere.">
          <Select
            value={fields.collection_point || ""}
            onChange={(event) => patch("collection_point", event.target.value)}
          >
            <option value="">—</option>
            {collectionPoints.map((location) => (
              <option key={location} value={location}>
                {location}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Company">
          <Select
            value={fields.company || ""}
            options={bootstrap?.companies || []}
            onChange={(event) => patch("company", event.target.value)}
          />
        </Field>

        <Field label="Posting date">
          <TextInput
            type="date"
            value={String(fields.posting_date || "").slice(0, 10)}
            onChange={(event) => patch("posting_date", event.target.value)}
          />
        </Field>

        <Field label="Remarks" className="md:col-span-2">
          <TextInput
            value={fields.remarks || ""}
            placeholder="Collected by, gate pass number…"
            onChange={(event) => patch("remarks", event.target.value)}
          />
        </Field>
      </fieldset>

      {readOnly ? null : (
        <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            <FileText size={12} /> Pull items from an invoice or order (optional)
          </p>
          <div className="grid gap-2 md:grid-cols-[10rem_1fr_auto]">
            <Select
              value={sourceType}
              options={bootstrap?.source_types || ["Sales Invoice", "Sales Order"]}
              onChange={(event) => onSourceTypeChange(event.target.value)}
            />
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <Select
                value={sourceName}
                className="pl-9"
                onChange={(event) => onSourceNameChange(event.target.value)}
              >
                <option value="">
                  {!canPickSource
                    ? "Select a customer and collection point first"
                    : sourcesLoading
                      ? "Loading…"
                      : sources.length
                        ? "Choose a document"
                        : "No pending documents"}
                </option>
                {sources.map((row) => (
                  <option key={row.name} value={row.name}>
                    {row.name} · {shortDate(row.date)} · {row.item_count} item(s) ·{" "}
                    {money(row.grand_total, row.currency || sourceCurrency)}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              variant="secondary"
              icon={Download}
              disabled={!sourceName || addingSource}
              onClick={onAddSource}
            >
              {addingSource ? "Adding…" : "Add items"}
            </Button>
          </div>
          {sourcesLoading ? (
            <div className="mt-2">
              <Spinner label="Loading documents" />
            </div>
          ) : null}
          {!sourcesLoading && canPickSource && !sources.length ? (
            <p className="mt-2 text-[11px] text-slate-400">
              No submitted {sourceType.toLowerCase()} with items left to hand over.
            </p>
          ) : null}
        </div>
      )}

      {fields.collection_point ? (
        <Badge tone="purple">Collection point: {fields.collection_point}</Badge>
      ) : null}
    </div>
  );
};

export default DeliverySourcePicker;
