import {
  Field,
  Select,
  Textarea,
  TextInput,
} from "@/components/pages/common/ui";
import PartyPicker from "../party/PartyPicker";

const TradeHeader = ({ doctype, fields, onChange, bootstrap, readOnly }) => {
  const patch = (key, value) => onChange({ ...fields, [key]: value });
  const isQuotation = doctype === "Quotation";

  return (
    <fieldset disabled={readOnly} className="grid min-w-0 gap-3 md:grid-cols-2">
      <PartyPicker
        doctype="Customer"
        label="Customer"
        required
        disabled={readOnly}
        value={fields.customer || ""}
        onChange={({ name }) => patch("customer", name)}
      />

      <PartyPicker
        doctype="Crossborder Supplier"
        label="Crossborder Supplier (optional)"
        disabled={readOnly}
        value={fields.crossborder_supplier || ""}
        onChange={({ name }) => patch("crossborder_supplier", name)}
      />

      <Field label="Transaction date">
        <TextInput
          type="date"
          value={(fields.transaction_date || "").slice(0, 10)}
          onChange={(event) => patch("transaction_date", event.target.value)}
        />
      </Field>

      {isQuotation ? (
        <Field label="Valid until">
          <TextInput
            type="date"
            value={(fields.valid_till || "").slice(0, 10)}
            onChange={(event) => patch("valid_till", event.target.value)}
          />
        </Field>
      ) : (
        <Field label="Delivery date">
          <TextInput
            type="date"
            value={(fields.delivery_date || "").slice(0, 10)}
            onChange={(event) => patch("delivery_date", event.target.value)}
          />
        </Field>
      )}

      <Field label="Currency">
        <Select
          value={fields.currency || ""}
          options={bootstrap?.currencies || []}
          onChange={(event) => patch("currency", event.target.value)}
        />
      </Field>

      <Field label="Price list">
        <Select
          value={fields.selling_price_list || ""}
          onChange={(event) => patch("selling_price_list", event.target.value)}
        >
          <option value="">—</option>
          {(bootstrap?.price_lists || []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Bank account">
        <Select
          value={fields.bank_account || ""}
          onChange={(event) => patch("bank_account", event.target.value)}
        >
          <option value="">—</option>
          {(bootstrap?.bank_accounts || []).map((option) => (
            <option key={option} value={option}>
              {option}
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

      {!isQuotation ? (
        <Field label="Customer PO number">
          <TextInput
            value={fields.po_no || ""}
            onChange={(event) => patch("po_no", event.target.value)}
          />
        </Field>
      ) : null}

      <Field label="Notes / terms" className="md:col-span-2">
        <Textarea
          rows={3}
          value={fields.notes || ""}
          placeholder="Payment terms, delivery instructions…"
          onChange={(event) => patch("notes", event.target.value)}
        />
      </Field>
    </fieldset>
  );
};

export default TradeHeader;
