import { GripVertical, Plus, Trash2 } from "lucide-react";
import { Button, Select, cx } from "@/components/pages/common/ui";

const TYPES = [
  { value: "Loading", label: "Loading" },
  { value: "Offloading", label: "Offloading" },
];

/**
 * Editable loading / offloading list.
 *
 * Rows are plain ``{type, location}`` objects: the journey owns its steps, so
 * extra stops (a second offloading point, say) are just more rows.
 */
const StopEditor = ({ stops = [], locations = [], disabled = false, onChange }) => {
  const update = (index, patch) =>
    onChange(stops.map((stop, position) => (position === index ? { ...stop, ...patch } : stop)));

  const remove = (index) => onChange(stops.filter((_stop, position) => position !== index));

  const add = () =>
    onChange([
      ...stops,
      {
        type: stops.length ? "Offloading" : "Loading",
        location: locations[0] || "",
      },
    ]);

  return (
    <div className="space-y-2">
      {stops.map((stop, index) => (
        <div key={`${stop.type}-${index}`} className="flex items-center gap-2">
          <GripVertical size={14} className="shrink-0 text-slate-300" />
          <Select
            value={stop.type}
            disabled={disabled}
            options={TYPES}
            onChange={(event) => update(index, { type: event.target.value })}
            className="!w-32 shrink-0"
          />
          <Select
            value={stop.location}
            disabled={disabled}
            options={locations.map((name) => ({ value: name, label: name }))}
            onChange={(event) => update(index, { location: event.target.value })}
            className={cx("flex-1", !stop.location && "border-amber-300")}
          />
          <button
            type="button"
            title="Remove step"
            disabled={disabled}
            onClick={() => remove(index)}
            className="shrink-0 rounded p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ))}

      {disabled ? null : (
        <Button variant="ghost" size="sm" icon={Plus} onClick={add}>
          Add step
        </Button>
      )}
    </div>
  );
};

export default StopEditor;
