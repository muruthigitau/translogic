import DoctypeListTable from "@/components/list/doctype/DoctypeListTable";

const SEARCH_FIELDS = [
  "name",
  "customer",
  "customer_name",
  "crossborder_supplier",
  "po_no",
];

const SalesOrderList = () => (
  <DoctypeListTable
    doctypeName="Sales Order"
    title="Sales Order"
    searchFields={SEARCH_FIELDS}
    searchPlaceholder="Search order, customer, supplier or PO number"
  />
);

export default SalesOrderList;
