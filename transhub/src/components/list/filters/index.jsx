import CustomButton from "@/components/common/buttons/Custom";
import DeleteButton from "@/components/common/buttons/Delete";
import PrimaryButton1 from "@/components/common/buttons/Primary1";
import ToastTemplates from "@/components/common/toast/ToastTemplates";
import LinkField from "@/components/fields/LinkField";
import { useModal } from "@/contexts/ModalContext";
import { faFilter, faRefresh } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useFrappePostCall } from "frappe-react-sdk";
import { useState } from "react";
import FilterDropdown from "./FilterDropdown";
import FilterSelect from "./FilterSelect";
import FilterText from "./FilterText";
import Sort from "./Sort";

const matchOptions = [
  { value: "equals", label: "Equals" },
  { value: "__icontains", label: "Contains" },
  { value: "__starts_with", label: "Starts With" },
  { value: "__ends_with", label: "Ends With" },
];

const Filters = ({
  filters,
  config,
  onFilterChange,
  handleClearFilters,
  applyFilters,
  title,
  handleAddButtonClick,
  refresh,
  selectedRows = [],
  doctype,
  isSubmittable,
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [filterList, setFilterList] = useState([]);
  const [sortField, setSortField] = useState("");
  const [sortOrder, setSortOrder] = useState("desc");

  const { openModal } = useModal();
  const { call: deleteDoc } = useFrappePostCall(
    "frappe.desk.reportview.delete_items",
  );

  const handleBulkDeleteProceed = async () => {
    if (!selectedRows.length || !doctype) return;

    const itemsToDelete = selectedRows.map((row) => row.name || row.id);

    return openModal({
      title: "Bulk Delete Confirmation",
      message: `Are you sure you want to delete the ${selectedRows.length} selected items? This action cannot be undone.`,
      confirmButtonStyles:
        "bg-red-600 hover:bg-red-700 text-white uppercase font-bold text-xs rounded-lg px-4 py-2",
      onConfirm: async () => {
        try {
          await deleteDoc({
            doctype: doctype,
            items: JSON.stringify(itemsToDelete),
          });
          ToastTemplates.success("Items deleted successfully.");
          if (refresh) refresh();
        } catch (error) {
          console.error("Bulk deletion failed:", error);
          ToastTemplates.error(
            error.message || "An error occurred while deleting the items.",
          );
          throw error;
        }
      },
    });
  };

  const handleAddFilter = (filter) => {
    setFilterList((prev) => [...prev, filter]);
    onFilterChange(filter.field, filter.matchType, filter.value);
  };

  const handleFilterChange = (name, type, value) => {
    onFilterChange(name, type, value);
  };

  const handleApplyFilters = () => {
    applyFilters();
  };

  const handleClearAllFilters = () => {
    setFilterList([]);
    handleClearFilters();
  };

  const handleSortFieldChange = (field) => {
    setSortField(field);
    onFilterChange("_sort_field", "equals", field.value);
  };

  const handleSortOrderChange = (order) => {
    setSortOrder(order);
    onFilterChange("_sort_order", "equals", order);
  };

  const getFieldComponent = (filterKey, filter) => {
    if (filterKey === "docstatus") {
      return (
        <FilterSelect
          placeholder="Status"
          name="docstatus"
          handleChange={(value) => handleFilterChange("docstatus", "=", value)}
          options={[
            { label: "Draft", value: "0" },
            { label: "Submitted", value: "1" },
            { label: "Cancelled", value: "2" },
          ]}
          value={filter?.value || ""}
        />
      );
    }

    const fieldConfig = config?.fields?.find(
      (f) => f.fieldname === filterKey || f.id === filterKey,
    );

    const currentValue = filter?.value ?? "";
    const currentOperator = filter?.operator ?? "__icontains";

    if (!fieldConfig) {
      return (
        <FilterText
          handleChange={(value) =>
            handleFilterChange(filterKey, "__icontains", value)
          }
          placeholder={filterKey === "name" ? "ID" : filterKey}
          name={filterKey}
          value={currentValue}
        />
      );
    }

    switch (fieldConfig.fieldtype) {
      case "Link":
        return (
          <div className="py-[0.25rem] px-2 border rounded bg-white">
            <LinkField
              field={fieldConfig}
              value={currentValue}
              placeholder={fieldConfig.label}
              onChange={(val) => handleFilterChange(filterKey, "equals", val)}
            />
          </div>
        );
      case "Select":
        return (
          <FilterSelect
            placeholder={fieldConfig.label}
            name={filterKey}
            handleChange={(value) =>
              handleFilterChange(filterKey, "value", value)
            }
            options={fieldConfig.options}
            value={currentValue}
          />
        );
      default:
        return (
          <FilterText
            placeholder={fieldConfig.label}
            name={filterKey}
            handleChange={(value) =>
              handleFilterChange(filterKey, currentOperator, value)
            }
            matchOptions={matchOptions}
            matchType={currentOperator}
            value={currentValue}
          />
        );
    }
  };

  const filterKeys = Object.keys(filters || {});

  const hasDocstatus = filterKeys.includes("docstatus");
  const otherFilters = filterKeys.filter((key) => key !== "docstatus");

  const orderedFilterKeys = [...otherFilters];
  if (hasDocstatus) {
    orderedFilterKeys.push("docstatus");
  }

  return (
    <div className="relative w-full z-10 p-4 flex flex-col gap-y-4 border-b border-gray-100">
      <div className="grid grid-cols-1 md:grid-cols-10 md:gap-x-2 gap-y-2">
        <div className="col-span-1 md:col-span-7 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-2 gap-y-2 w-full items-end">
          {orderedFilterKeys.map((filterKey) => (
            <div className="flex flex-col text-[12px]" key={filterKey}>
              {getFieldComponent(filterKey, filters[filterKey])}
            </div>
          ))}
        </div>

        <div className="col-span-1 md:col-span-3 flex flex-col gap-y-2">
          <div className="flex flex-row justify-end w-full bg-white border-b-0 border-b-solid rounded-t-2xl border-b-transparent">
            <div className="text-right flex items-center justify-end space-x-4">
              <CustomButton
                className={"!items-center py-1"}
                icon={faRefresh}
                onClick={refresh}
              />
              <button
                type="button"
                onClick={handleBulkDeleteProceed}
                disabled={!selectedRows.length}
                className={
                  !selectedRows.length ? "opacity-50 cursor-not-allowed" : ""
                }
              >
                <DeleteButton />
              </button>
              <button type="button" onClick={handleAddButtonClick}>
                <PrimaryButton1 text={`+ Add ${title || config?.name}`} />
              </button>
            </div>
          </div>

          <div className="flex w-full items-start justify-end space-x-2 col-span-1 md:col-span-3">
            <div className="flex justify-end h-fit w-full text-[13px] text-gray-700 font-medium">
              <div className="flex justify-end w-full">
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="py-[0.25rem] px-3 bg-gray-100 hover:bg-gray-200 border border-gray-300 rounded-l-md flex items-center space-x-2 transition-colors"
                >
                  <FontAwesomeIcon icon={faFilter} className="text-gray-500" />
                  <span>Filter</span>
                </button>
                <button
                  onClick={handleClearAllFilters}
                  className="py-[0.25rem] px-3 bg-gray-100 hover:bg-gray-200 border-y border-r border-gray-300 rounded-r-md text-gray-500 transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="flex w-full items-start justify-end">
              <Sort
                fields={
                  config?.fields?.map((f) => ({
                    value: f.fieldname,
                    label: f.label,
                  })) || []
                }
                sortField={sortField}
                sortOrder={sortOrder}
                onSortFieldChange={handleSortFieldChange}
                onSortOrderChange={handleSortOrderChange}
                config={config}
              />
            </div>

            {showDropdown && (
              <FilterDropdown
                fields={config?.fields || []}
                filters={filterList}
                onAddFilter={handleAddFilter}
                onClose={() => setShowDropdown(false)}
                onApplyFilters={handleApplyFilters}
                onClearFilters={handleClearAllFilters}
                config={config}
                filterList={filterList}
                setFilterList={setFilterList}
                isSubmittable={isSubmittable}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Filters;
