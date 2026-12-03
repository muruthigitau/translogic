import { Search, Wand2 } from "lucide-react";
import DocLink from "@/components/common/DocLink";
import { Badge, Button, Checkbox, Spinner, TextInput } from "@/components/pages/common/ui";
import { money, shortDate } from "@/components/pages/common/constants";

/**
 * Friendly invoice picker: tick the invoices to settle, then fine-tune the
 * allocated amount on each row (or allocate the whole receipt in one click).
 */
const InvoiceAllocator = ({
  invoices,
  allocations,
  search,
  onSearch,
  onChange,
  onAllocateFull,
  currency,
  loading,
  disabled,
}) => {
  const total = Object.values(allocations).reduce(
    (sum, value) => sum + Number(value || 0),
    0,
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[12rem]">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <TextInput
            value={search}
            placeholder="Search unpaid or partially paid invoices"
            className="pl-9"
            disabled={disabled}
            onChange={(event) => onSearch(event.target.value)}
          />
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={Wand2}
          disabled={disabled || !invoices.length}
          onClick={onAllocateFull}
        >
          Allocate in full
        </Button>
        <span className="text-xs text-slate-500">
          Allocated {money(total, currency)}
        </span>
      </div>

      {loading ? (
        <Spinner label="Loading outstanding invoices" />
      ) : (
        <div className="max-h-[45vh] overflow-y-auto rounded-xl border border-slate-100">
          <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
            <thead className="sticky top-0 bg-slate-50/95 backdrop-blur">
              <tr>
                <th className="w-10 px-2 py-2" />
                {["Invoice", "Posting", "Due", "Total", "Outstanding", "Allocate"].map(
                  (label) => (
                    <th
                      key={label}
                      className="whitespace-nowrap px-2 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-500"
                    >
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {invoices.map((invoice) => {
                const allocated = allocations[invoice.name];
                return (
                  <tr key={invoice.name} className="hover:bg-purple-50/40">
                    <td className="px-2 py-2 text-center">
                      <Checkbox
                        checked={allocated !== undefined}
                        disabled={disabled}
                        onChange={(event) =>
                          onChange(
                            invoice.name,
                            event.target.checked ? invoice.outstanding_amount : undefined,
                          )
                        }
                      />
                    </td>
                    <td className="px-2 py-2">
                      <DocLink
                        doctype="Sales Invoice"
                        name={invoice.name}
                        className="text-xs font-semibold"
                      />
                      {invoice.payment_term ? (
                        <span className="block text-[11px] text-slate-400">{invoice.payment_term}</span>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 text-xs text-slate-500">
                      {shortDate(invoice.posting_date)}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 text-xs text-slate-500">
                      {shortDate(invoice.due_date)}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 text-right text-xs text-slate-600">
                      {money(invoice.invoice_amount, currency)}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 text-right">
                      <Badge tone={invoice.outstanding_amount > 0 ? "amber" : "green"}>
                        {money(invoice.outstanding_amount, currency)}
                      </Badge>
                    </td>
                    <td className="w-32 px-2 py-2">
                      <TextInput
                        type="number"
                        step="0.01"
                        value={allocated ?? ""}
                        disabled={disabled || allocated === undefined}
                        onChange={(event) => onChange(invoice.name, event.target.value)}
                      />
                    </td>
                  </tr>
                );
              })}
              {!invoices.length ? (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-xs text-slate-400">
                    {disabled
                      ? "Select a customer to see their outstanding invoices."
                      : "No unpaid or partially paid invoices for this customer."}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-[11px] text-slate-400">
        Allocation is checked against the current outstanding amount of every invoice, and can
        never exceed the payment amount.
      </p>
    </div>
  );
};

export default InvoiceAllocator;
