import { useDeleteHandler } from "@/components/list/TableTemplate/DeleteHandler";
import { useModal } from "@/contexts/ModalContext";
import { timeAgo } from "@/utils/DateFormat";
import { ChevronRight, Pencil, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

const STATUS_META = {
  0: { label: "Draft", className: "bg-amber-100 text-amber-700" },
  1: { label: "Submitted", className: "bg-emerald-100 text-emerald-700" },
  2: { label: "Cancelled", className: "bg-rose-100 text-rose-700" },
};

const keyOf = (field) => field?.fieldname || field?.id;

const formatValue = (value) => {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return "";
  return String(value);
};

const initialsOf = (item) =>
  (item?.name || "").replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() ||
  "—";

/**
 * Card list that replaces the wide desktop table on phones: one tappable card
 * per record, status pill, up to three key fields and inline edit/delete.
 */
const MobileCardList = ({
  data = [],
  updatedFields = [],
  currentPathWithoutParams = "",
  doctype,
  isSubmittable,
  setLoading,
  refresh,
}) => {
  const navigate = useNavigate();
  const { openModal } = useModal();
  const { handleDelete } = useDeleteHandler();

  const detailFields = updatedFields.filter((field) => {
    const key = keyOf(field);
    return key && key !== "name" && key !== "docstatus";
  });

  return (
    <div className="space-y-2 px-3 pb-4 pt-2">
      {data.map((item) => {
        const detailUrl = `${currentPathWithoutParams}/${item.name}`;
        const status = STATUS_META[item.docstatus ?? 0];
        const imageField = detailFields.find(
          (field) =>
            (field.type === "image" || field.fieldtype === "Attach Image") &&
            item[keyOf(field)],
        );

        const meta = detailFields
          .map((field) => ({
            key: keyOf(field),
            label: field.label || field.name || keyOf(field),
            value: formatValue(item[keyOf(field)]),
          }))
          .filter((entry) => entry.value);

        const headline = meta[0];
        const chips = headline ? meta.slice(1, 4) : meta.slice(0, 3);

        return (
          <article
            key={item.name}
            className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm shadow-slate-200/60 transition-all duration-150 active:scale-[0.995]"
          >
            <button
              type="button"
              onClick={() => navigate(detailUrl)}
              className="flex w-full items-start gap-3 p-3 text-left active:bg-slate-50/70"
            >
              {imageField ? (
                <img
                  src={item[keyOf(imageField)]}
                  alt={item.name}
                  className="h-10 w-10 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tl from-purple-700 to-pink-500 text-[11px] font-bold text-white">
                  {initialsOf(item)}
                </span>
              )}

              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-2">
                  <span className="truncate text-[13px] font-bold leading-5 text-slate-900">
                    {item.name}
                  </span>
                  {isSubmittable && status ? (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${status.className}`}
                    >
                      {status.label}
                    </span>
                  ) : null}
                </span>

                {headline ? (
                  <span className="mt-0.5 block truncate text-xs text-slate-500">
                    {headline.value}
                  </span>
                ) : null}

                {chips.length ? (
                  <span className="mt-1.5 flex flex-wrap gap-1">
                    {chips.map((chip) => (
                      <span
                        key={chip.key}
                        className="max-w-[45%] truncate rounded-md bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500"
                      >
                        <span className="text-slate-400">{chip.label}: </span>
                        {chip.value}
                      </span>
                    ))}
                  </span>
                ) : null}
              </span>

              <ChevronRight size={16} className="mt-2 shrink-0 text-slate-300" />
            </button>

            <div className="flex items-center justify-between gap-2 border-t border-slate-50 bg-slate-50/40 px-3 py-1.5">
              <span className="truncate text-[10px] font-medium text-slate-400">
                {item.modified
                  ? `Updated ${timeAgo(new Date(item.modified))}`
                  : ""}
              </span>

              <span className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => navigate(detailUrl)}
                  aria-label={`Edit ${item.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors active:bg-white active:text-purple-600"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${item.name}`}
                  onClick={() =>
                    handleDelete({
                      id: item.name,
                      doctype,
                      openModal,
                      setLoading,
                      refresh,
                    })
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-400 transition-colors active:bg-white active:text-rose-600"
                >
                  <Trash2 size={14} />
                </button>
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
};

export default MobileCardList;
