import DoctypeListTable from "@/components/list/doctype/DoctypeListTable";

const SEARCH_FIELDS = [
  "name",
  "customer_name",
  "tax_id",
  "mobile_no",
  "email_id",
];

const CustomerList = () => (
  <DoctypeListTable
    doctypeName="Customer"
    title="Customer"
    searchFields={SEARCH_FIELDS}
    searchPlaceholder="Search customer, tax id, mobile or email"
  />
);

export default CustomerList;
