import DoctypeListTable from "@/components/list/doctype/DoctypeListTable";

const SEARCH_FIELDS = ["name", "customer", "customer_name", "po_no"];

const SalesInvoiceList = () => (
  <DoctypeListTable
    doctypeName="Sales Invoice"
    title="Sales Invoice"
    searchFields={SEARCH_FIELDS}
    searchPlaceholder="Search invoice, customer or PO number"
  />
);

export default SalesInvoiceList;
