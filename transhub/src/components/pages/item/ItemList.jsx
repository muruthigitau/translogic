import DoctypeListTable from "@/components/list/doctype/DoctypeListTable";

const SEARCH_FIELDS = [
  "name",
  "item_name",
  "company",
  "customer",
  "customer_name",
  "crossborder_supplier",
  "weight",
  "packaging_type",
  "description",
];

const ItemList = () => (
  <DoctypeListTable
    doctypeName="Crossborder Item"
    title="Crossborder Item"
    searchFields={SEARCH_FIELDS}
    searchPlaceholder="Search item, customer, supplier, weight or packaging"
  />
);

export default ItemList;
