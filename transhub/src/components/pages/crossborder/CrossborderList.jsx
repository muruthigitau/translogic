import DoctypeListTable from "@/components/list/doctype/DoctypeListTable";

const SEARCH_FIELDS = [
  "name",
  "company",
  "status",
  "vehicle",
  "loading_point",
  "destination",
  "current_action",
];

const CrossborderList = () => (
  <DoctypeListTable
    doctypeName="Crossborder"
    title="Crossborder"
    searchFields={SEARCH_FIELDS}
    searchPlaceholder="Search journey, company, vehicle or location"
  />
);

export default CrossborderList;
