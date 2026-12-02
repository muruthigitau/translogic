import { useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import { API, callGet } from "@/components/pages/common/api";
import {
  Badge,
  Button,
  Checkbox,
  Modal,
  Select,
  Spinner,
  TextInput,
} from "@/components/pages/common/ui";
import { money, statusTone } from "@/components/pages/common/constants";
import { notify } from "@/utils/notify";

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
}) => {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(fixedStatus ?? "New");
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState({});
  const [loading, setLoading] = useState(false);
  const ready = Boolean(company && customer && (!destination || destination));

  useEffect(() => {
    if (fixedStatus !== undefined) setStatus(fixedStatus);
  }, [fixedStatus]);

  useEffect(() => {
    if (!open) return undefined;
    if (!ready) {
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
      })
        .then((response) => mounted && setRows(response || []))
        .catch((error) => mounted && notify.error(error.message))
        .finally(() => mounted && setLoading(false));
    }, 200);
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [open, search, status, company, customer, destination, method, ready]);

  useEffect(() => {
    if (!open) setSelected({});
  }, [open]);

  const toggle = (row) =>
    setSelected((current) => ({ ...current, [row.name]: !current[row.name] }));

  const chosen = rows.filter((row) => selected[row.name]);

  const add = () => {
    if (!chosen.length) return;
    onSelect(chosen);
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
          <Button icon={Plus} onClick={add} disabled={!chosen.length}>
            Add selected ({chosen.length})
          </Button>
        </>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <TextInput
            value={search}
            placeholder="Search item, name, customer or weight"
            className="pl-9"
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {fixedStatus === undefined ? (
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
        ) : null}
      </div>

      {!ready ? (
        <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50/60 px-3 py-6 text-center text-xs text-amber-700">
          {hint || "Select a company and a customer first — only their crossborder items can be added."}
        </div>
      ) : loading ? (
        <Spinner label="Searching items" />
      ) : (
        <div className="max-h-[55vh] overflow-y-auto rounded-xl border border-slate-100">
          <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
            <thead className="bg-slate-50/80">
              <tr>
                <th className="px-3 py-2" />
                <th className="px-3 py-2 text-[11px] font-bold uppercase text-slate-500">
                  Item
                </th>
                <th className="px-3 py-2 text-[11px] font-bold uppercase text-slate-500">
                  Customer
                </th>
                <th className="px-3 py-2 text-[11px] font-bold uppercase text-slate-500">
                  Status
                </th>
                <th className="px-3 py-2 text-right text-[11px] font-bold uppercase text-slate-500">
                  Price
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {rows.map((row) => (
                <tr key={row.name} className="hover:bg-purple-50/40">
                  <td className="px-3 py-2">
                    <Checkbox
                      checked={Boolean(selected[row.name])}
                      onChange={() => toggle(row)}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      className="text-left"
                      onClick={() => toggle(row)}
                    >
                      <span className="block font-semibold text-slate-800">
                        {row.item_name}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {[row.name, row.weight, row.packaging_type]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </button>
                  </td>
                  <td className="px-3 py-2 text-slate-600">
                    {row.customer_name || row.customer || "—"}
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-right text-slate-600">
                    {money(row.price)}
                  </td>
                </tr>
              ))}
              {!rows.length ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-xs text-slate-400">
                    No items match this search.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
};

export default ItemPickerModal;
