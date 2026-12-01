import DoctypeListTable from "@/components/list/doctype/DoctypeListTable";

const SEARCH_FIELDS = [
  "name",
  "party_name",
  "customer_name",
  "crossborder_supplier",
];

const QuotationList = () => (
  <DoctypeListTable
    doctypeName="Quotation"
    title="Quotation"
    searchFields={SEARCH_FIELDS}
    searchPlaceholder="Search quotation, customer or crossborder supplier"
  />
);

export default QuotationList;
