import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import ReactSelect from "react-select";
import { API, callGet } from "@/components/pages/common/api";
import { Button, Modal, Select } from "@/components/pages/common/ui";
import { notify } from "@/utils/notify";

const optionLabel = (row) =>
  [row.name, row.item_name, row.weight, row.packaging_type].filter(Boolean).join(" · ");

/**
 * Multi-select picker for crossborder items.
 *
 * The field itself searches the server (so filters like company, customer,
 * collection point and status always apply) and keeps the chosen items as
 * removable chips; `exclude` hides whatever is already on the document.
 */
const ItemPickerModal = ({
  open,
  onClose,
  onSelect,
  company,
  customer,
  destination,
  status: fixedStatus,
  method = API.trade.searchItems,
  title = "Add crossborder items",
  hint,
  exclude = [],
}) => {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(fixedStatus ?? "New");
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const ready = Boolean(company && customer);
  const excludedKey = exclude.join(",");

  useEffect(() => {
    if (fixedStatus !== undefined) setStatus(fixedStatus);
  }, [fixedStatus]);

  useEffect(() => {
    if (!open) {
      setSelected([]);
      setSearch("");
    }
  }, [open]);

  useEffect(() => {
    if (!open || !ready) {
      setRows([]);
      return undefined;
    }
    let mounted = true;
    setLoading(true);
    const timer = setTimeout(() => {
      callGet(method, {
        search,
        status,
        limit: 50,
        company,
        customer,
        destination,
        exclude: JSON.stringify(excludedKey ? excludedKey.split(",") : []),
      })
        .then((response) => {
          if (!mounted) return;
          // Items already on the document never come back from the server, but
          // filter again so a stale response can't reintroduce them.
          const skip = new Set(excludedKey ? excludedKey.split(",") : []);
          setRows((response || []).filter((row) => !skip.has(row.name)));
        })
        .catch((error) => mounted && notify.error(error.message))
        .finally(() => mounted && setLoading(false));
    }, 200);
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [open, search, status, company, customer, destination, method, ready, excludedKey]);

  const options = useMemo(
    () => rows.map((row) => ({ value: row.name, label: optionLabel(row), row })),
    [rows],
  );

  // The control grows a row at a time as items are picked (roughly four chips
  // per row on the wide modal), and stops growing once the list can scroll.
  const chipRows = Math.ceil(selected.length / 4);
  const pickerHeight = `${Math.min(3.25 + chipRows * 1.75, 12)}rem`;

  const add = () => {
    if (!selected.length) return;
    onSelect(
      selected.map(
        (option) => option.row || { name: option.value, item_name: option.label },
      ),
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      wide
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button icon={Plus} onClick={add} disabled={!selected.length}>
            Add selected ({selected.length})
          </Button>
        </>
      }
    >
      {!ready ? (
        <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50/60 px-3 py-6 text-center text-xs text-amber-700">
          {hint ||
            "Select a company and a customer first — only their crossborder items can be added."}
        </div>
      ) : (
        <div className="space-y-3">
          {fixedStatus === undefined ? (
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={status}
                options={[
                  { value: "", label: "All statuses" },
                  { value: "New", label: "New only" },
                  { value: "Received", label: "Received" },
                  { value: "Loading", label: "Loading" },
                  { value: "In Transit", label: "In transit" },
                ]}
                className="w-44"
                onChange={(event) => setStatus(event.target.value)}
              />
              <span className="text-[11px] text-slate-400">
                {rows.length} item{rows.length === 1 ? "" : "s"} available
              </span>
            </div>
          ) : null}

          <div className="item-multiselect" style={{ "--picker-height": pickerHeight }}>
            <ReactSelect
              isMulti
              isSearchable
              isClearable
              isLoading={loading}
              classNamePrefix="custom-select"
              placeholder="Type to search items, then pick one or more…"
              options={options}
              value={selected}
              onChange={(value) => setSelected(value || [])}
              onInputChange={(value, meta) => {
                if (meta.action === "input-change") setSearch(value);
              }}
              filterOption={null}
              noOptionsMessage={() =>
                loading ? "Searching…" : "No items available for this search"
              }
              closeMenuOnSelect={false}
              blurInputOnSelect={false}
              menuPlacement="auto"
              menuListProps={{ "aria-label": "Available items" }}
            />
          </div>

          <p className="text-[11px] text-slate-400">
            {selected.length
              ? `${selected.length} selected · `
              : ""}
            Only items that are not already on this document are listed.
          </p>
        </div>
      )}
    </Modal>
  );
};

export default ItemPickerModal;
