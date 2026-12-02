import DoctypeListTable from "@/components/list/doctype/DoctypeListTable";

const SEARCH_FIELDS = ["name", "party", "party_name", "reference_no"];

const PaymentEntryList = () => (
  <DoctypeListTable
    doctypeName="Payment Entry"
    title="Payment Entry"
    searchFields={SEARCH_FIELDS}
    searchPlaceholder="Search payment, customer or reference"
  />
);

export default PaymentEntryList;
