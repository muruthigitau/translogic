import DoctypeListTable from "@/components/list/doctype/DoctypeListTable";

const SEARCH_FIELDS = ["name", "customer", "customer_name", "status"];

const DeliveryNoteList = () => (
  <DoctypeListTable
    doctypeName="Delivery Note"
    title="Delivery Note"
    searchFields={SEARCH_FIELDS}
    searchPlaceholder="Search delivery note, customer or status"
  />
);

export default DeliveryNoteList;
