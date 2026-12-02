import {
  Checkbox,
  Field,
  Select,
  Textarea,
  TextInput,
} from "@/components/pages/common/ui";

const ItemFields = ({ fields, bootstrap, onChange }) => {
  const patch = (key, value) => onChange({ ...fields, [key]: value });

  const patchCompany = (company) => {
    const defaults = bootstrap?.company_defaults?.[company] || {};
    onChange({
      ...fields,
      company,
      received_at: defaults.received_at || fields.received_at || "",
      destination: defaults.destination || fields.destination || "",
    });
  };

  return (
    <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
      <Field label="Company" required>
        <Select
          value={fields.company || ""}
          options={bootstrap?.companies || []}
          onChange={(event) => patchCompany(event.target.value)}
        >
          <option value="">—</option>
        </Select>
      </Field>
      <Field label="Item name" required className="lg:col-span-2">
        <TextInput
          value={fields.item_name || ""}
          onChange={(event) => patch("item_name", event.target.value)}
        />
      </Field>
      <Field label="Item group">
        <Select
          value={fields.item_group || ""}
          options={bootstrap?.item_groups || []}
          onChange={(event) => patch("item_group", event.target.value)}
        />
      </Field>
      <Field label="Status">
        <Select
          value={fields.status || "New"}
          options={bootstrap?.statuses || []}
          onChange={(event) => patch("status", event.target.value)}
        />
      </Field>
      <Field label="Condition">
        <Select
          value={fields.item_condition || "New"}
          options={bootstrap?.conditions || ["New", "Used", "Mixed"]}
          onChange={(event) => patch("item_condition", event.target.value)}
        />
      </Field>
      <Field label="Weight">
        <TextInput
          value={fields.weight || ""}
          placeholder="e.g. 120kg"
          onChange={(event) => patch("weight", event.target.value)}
        />
      </Field>
      <Field label="Packaging type">
        <TextInput
          value={fields.packaging_type || ""}
          placeholder="Carton, pallet, drum…"
          onChange={(event) => patch("packaging_type", event.target.value)}
        />
      </Field>
      <Field label="Quantity">
        <TextInput
          type="number"
          step="0.01"
          value={fields.quantity ?? ""}
          onChange={(event) => patch("quantity", event.target.value)}
        />
      </Field>
      <Field label="Price">
        <TextInput
          type="number"
          step="0.01"
          value={fields.price ?? ""}
          onChange={(event) => patch("price", event.target.value)}
        />
      </Field>
      <Field label="Received at" required>
        <Select
          value={fields.received_at || ""}
          onChange={(event) => patch("received_at", event.target.value)}
        >
          <option value="">—</option>
          {(bootstrap?.locations || []).map((location) => (
            <option key={location} value={location}>
              {location}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Destination" required>
        <Select
          value={fields.destination || ""}
          onChange={(event) => patch("destination", event.target.value)}
        >
          <option value="">—</option>
          {(bootstrap?.locations || []).map((location) => (
            <option key={location} value={location}>
              {location}
            </option>
          ))}
        </Select>
      </Field>
      <div className="flex items-end gap-4 pb-2">
        <Checkbox
          label="Paid"
          checked={Boolean(fields.paid)}
          onChange={(event) => patch("paid", event.target.checked ? 1 : 0)}
        />
        <Checkbox
          label="Hide from inventory"
          checked={Boolean(fields.exclude_in_inventory_list)}
          onChange={(event) =>
            patch("exclude_in_inventory_list", event.target.checked ? 1 : 0)
          }
        />
      </div>
      <Field label="Description" className="sm:col-span-2 2xl:col-span-4">
        <Textarea
          value={fields.description || ""}
          rows={3}
          onChange={(event) => patch("description", event.target.value)}
        />
      </Field>
    </div>
  );
};

export default ItemFields;
