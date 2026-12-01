import { Checkbox, Field, Select, TextInput } from "@/components/pages/common/ui";

const PartyBasics = ({ config, fields, bootstrap, onChange, disabled }) => {
  const patch = (key, value) => onChange({ ...fields, [key]: value });

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <Field label={`${config.title} name`} required className="sm:col-span-2 xl:col-span-2">
        <TextInput
          value={fields.party_name || ""}
          placeholder={`e.g. ${config.partyType === "Customer" ? "Acme Traders Ltd" : "Guangzhou Supplies Co."}`}
          disabled={disabled}
          onChange={(event) => patch("party_name", event.target.value)}
        />
      </Field>

      <Field label="Type">
        <Select
          value={fields.type || "Company"}
          options={bootstrap?.[config.typeOptionsKey] || [
            "Company",
            "Individual",
            "Partnership",
          ]}
          disabled={disabled}
          onChange={(event) => patch("type", event.target.value)}
        />
      </Field>

      <Field label={config.groupLabel}>
        <Select
          value={fields.group || ""}
          options={bootstrap?.[config.groupOptionsKey] || []}
          disabled={disabled}
          onChange={(event) => patch("group", event.target.value)}
        />
      </Field>

      <Field
        label="Tax ID / VAT number"
        hint="Used on invoices and tax reports"
      >
        <TextInput
          value={fields.tax_id || ""}
          placeholder="e.g. P051234567X"
          disabled={disabled}
          onChange={(event) => patch("tax_id", event.target.value)}
        />
      </Field>

      <Field label="Default currency">
        <Select
          value={fields.currency || ""}
          options={bootstrap?.currencies || []}
          disabled={disabled}
          onChange={(event) => patch("currency", event.target.value)}
        />
      </Field>

      {config.showTerritory ? (
        <Field label="Territory">
          <Select
            value={fields.territory || ""}
            options={bootstrap?.territories || []}
            disabled={disabled}
            onChange={(event) => patch("territory", event.target.value)}
          />
        </Field>
      ) : null}

      <Field label="Website">
        <TextInput
          value={fields.website || ""}
          placeholder="https://"
          disabled={disabled}
          onChange={(event) => patch("website", event.target.value)}
        />
      </Field>

      <div className="flex items-end pb-2">
        <Checkbox
          label="Disabled"
          checked={Boolean(fields.disabled)}
          disabled={disabled}
          onChange={(event) => patch("disabled", event.target.checked ? 1 : 0)}
        />
      </div>
    </div>
  );
};

export default PartyBasics;
