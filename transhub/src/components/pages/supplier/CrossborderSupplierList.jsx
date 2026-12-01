import DoctypeListTable from "@/components/list/doctype/DoctypeListTable";

const SEARCH_FIELDS = [
  "name",
  "supplier_name",
  "tax_id",
  "mobile_no",
  "email_id",
];

const CrossborderSupplierList = () => (
  <DoctypeListTable
    doctypeName="Crossborder Supplier"
    title="Crossborder Supplier"
    searchFields={SEARCH_FIELDS}
    searchPlaceholder="Search supplier, tax id, mobile or email"
  />
);

export default CrossborderSupplierList;
