import PartyPicker from "../party/PartyPicker";

const ItemParties = ({ fields, onChange }) => {
  const patch = (key, value) => onChange({ ...fields, [key]: value });

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <PartyPicker
        doctype="Customer"
        label="Customer"
        required
        value={fields.customer || ""}
        onChange={({ name }) => patch("customer", name)}
      />
      <PartyPicker
        doctype="Crossborder Supplier"
        label="Crossborder Supplier"
        value={fields.crossborder_supplier || ""}
        onChange={({ name }) => patch("crossborder_supplier", name)}
      />
    </div>
  );
};

export default ItemParties;
