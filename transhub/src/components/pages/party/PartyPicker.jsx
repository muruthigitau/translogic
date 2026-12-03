import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Search, UserPlus } from "lucide-react";
import DocLink from "@/components/common/DocLink";
import { API, callGet } from "@/components/pages/common/api";
import { Field, TextInput } from "@/components/pages/common/ui";

const NEW_ROUTES = {
  Customer: "/customer/new",
  "Crossborder Supplier": "/crossborder-supplier/new",
};

/**
 * Searchable picker for one party doctype at a time. Customer and Crossborder
 * Supplier are separate fields on purpose — no "party type" switch.
 */
const PartyPicker = ({
  doctype = "Customer",
  label = "Customer",
  value,
  onChange,
  placeholder,
  disabled,
  required,
  error,
}) => {
  const [search, setSearch] = useState(value || "");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    setSearch(value || "");
  }, [value]);

  useEffect(() => {
    const handler = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const response = await callGet(API.party.list, {
          party_type: doctype,
          search: search === value ? "" : search,
          page_length: 8,
        });
        if (active) setResults(response?.data || []);
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, search, doctype, value]);

  const pick = (row) => {
    if (disabled) return;
    const display = row.customer_name || row.supplier_name || row.name;
    onChange?.({ name: row.name, label: display });
    setSearch(display);
    setOpen(false);
  };

  return (
    <Field label={label} required={required} error={error}>
      {/* Read-only fieldset (submitted docs): the party itself is the link. */}
      {disabled && value ? (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
          <DocLink doctype={doctype} name={value} className="text-sm font-semibold">
            {search || value}
          </DocLink>
          <ExternalLink size={13} className="shrink-0 text-slate-400" />
        </div>
      ) : (
        <div className="relative" ref={containerRef}>
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <TextInput
            value={search}
            disabled={disabled}
            placeholder={
              placeholder || `Search ${doctype.toLowerCase()} by name, tax id or mobile`
            }
            className={value ? "pl-9 pr-9" : "pl-9"}
            onFocus={() => setOpen(true)}
            onBlur={() => {
              if (search !== value) setSearch(value || "");
            }}
            onChange={(event) => {
              setSearch(event.target.value);
              setOpen(true);
              if (!event.target.value) onChange?.({ name: null, label: null });
            }}
          />
          {value ? (
            <DocLink
              doctype={doctype}
              name={value}
              title={`Open ${doctype} ${value}`}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-purple-700 hover:no-underline"
            >
              <ExternalLink size={13} />
            </DocLink>
          ) : null}
          {open && !disabled ? (
          <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-xl border border-slate-100 bg-white shadow-xl">
            {loading ? (
              <p className="px-3 py-3 text-xs text-slate-400">Searching…</p>
            ) : results.length ? (
              <ul className="max-h-64 overflow-y-auto">
                {results.map((row) => (
                  <li key={row.name}>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => pick(row)}
                      className="flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left transition hover:bg-purple-50"
                    >
                      <span className="text-sm font-semibold text-slate-700">
                        {row.customer_name || row.supplier_name || row.name}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {[row.name, row.tax_id, row.mobile_no, row.email_id]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-3 py-3 text-xs text-slate-400">No records found.</p>
            )}
            <Link
              to={NEW_ROUTES[doctype] || "/customer/new"}
              className="flex items-center gap-2 border-t border-slate-100 px-3 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-50"
            >
              <UserPlus size={13} /> New {doctype}
            </Link>
          </div>
        ) : null}
        </div>
      )}
    </Field>
  );
};

export default PartyPicker;
