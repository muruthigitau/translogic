/**
 * FilterBar – inline filter bar with standard filters on left, Add Filter on right, and active filter badges.
 * Ported from nppos FilterBar approach.
 */

import CustomButton from "@/components/common/buttons/Custom";
import DeleteButton from "@/components/common/buttons/Delete";
import PrimaryButton1 from "@/components/common/buttons/Primary1";
import ToastTemplates from "@/components/common/toast/ToastTemplates";
import LinkField from "@/components/fields/LinkField";
import { useModal } from "@/contexts/ModalContext";
import {
  faFilter,
  faRefresh,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useFrappePostCall } from "frappe-react-sdk";
import { useState } from "react";
import FilterDropdown from "./FilterDropdown";
import FilterSelect from "./FilterSelect";
import FilterText from "./FilterText";
import Sort from "./Sort";

const matchOptions = [
  { value: "=", label: "Equals" },
  { value: "like", label: "Contains" },
  { value: "__starts_with", label: "Starts With" },
  { value: "__ends_with", label: "Ends With" },
];

const FilterBar = ({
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
  const [filterRows, setFilterRows] = useState([]);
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
          await deleteDoc({ doctype, items: JSON.stringify(itemsToDelete) });
          ToastTemplates.success("Items deleted successfully.");
          if (refresh) refresh();
        } catch (error) {
          ToastTemplates.error(
            error.message || "An error occurred while deleting the items.",
          );
          throw error;
        }
      },
    });
  };

  const standardFilterFields = (config?.fields || []).filter(
    (f) =>
      f.in_standard_filter === 1 &&
      f.fieldname !== "name" &&
      !f.fieldtype?.includes("Break"),
  );

  const filterableFields = (config?.fields || []).filter(
    (f) => !f.fieldtype?.includes("Break") && !f.hidden,
  );

  const appliedFilterKeys = Object.keys(filters || {}).filter(
    (k) =>
      k !== "name" &&
      filters[k]?.value !== "" &&
      filters[k]?.value !== null &&
      filters[k]?.value !== undefined,
  );

  const handleApplyFilters = () => {
    filterRows.forEach((pf) => {
      if (pf.fieldname && pf.value) {
        onFilterChange(pf.fieldname, pf.operator, pf.value);
      }
    });
    setFilterRows([]);
    applyFilters();
    setShowDropdown(false);
  };

  const handleRemoveFilter = (key) => {
    onFilterChange(key, filters[key]?.operator || "like", "");
  };

  const handleClearAllFilters = () => {
    setFilterRows([]);
    handleClearFilters();
  };

  const handleSortFieldChange = (field) => {
    setSortField(field);
    onFilterChange("_sort_field", "equals", field?.value || "");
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
          handleChange={(value) => onFilterChange("docstatus", "=", value)}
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
    const currentOperator = filter?.operator ?? "like";

    if (!fieldConfig) {
      return (
        <FilterText
          handleChange={(value) => onFilterChange(filterKey, "like", value)}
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
              onChange={(val) => onFilterChange(filterKey, "=", val || "")}
            />
          </div>
        );
      case "Select":
        return (
          <FilterSelect
            placeholder={fieldConfig.label}
            name={filterKey}
            handleChange={(value) => onFilterChange(filterKey, "=", value)}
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
              onFilterChange(filterKey, currentOperator, value)
            }
            matchOptions={matchOptions}
            matchType={currentOperator}
            value={currentValue}
          />
        );
    }
  };

  const filterKeys = Object.keys(filters || {});
  const orderedFilterKeys = [
    "name",
    ...standardFilterFields.map((f) => f.fieldname),
    "docstatus",
  ].filter((k) => filterKeys.includes(k));

  const hasActiveFilters = appliedFilterKeys.length > 0;

  return (
    <div className="flex flex-col bg-white border-b border-gray-100">
      <div className="grid grid-cols-1 md:grid-cols-10 md:gap-x-2 gap-y-2 p-4">
        <div className="col-span-1 md:col-span-7 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-2 gap-y-2 w-full items-end">
          {orderedFilterKeys.map((filterKey) => (
            <div className="flex flex-col text-[12px]" key={filterKey}>
              {getFieldComponent(filterKey, filters[filterKey])}
            </div>
          ))}
        </div>

        <div className="col-span-1 md:col-span-3 flex flex-col gap-y-2">
          <div className="flex flex-row justify-end w-full">
            <div className="text-right flex items-center justify-end space-x-4">
              <CustomButton
                className="!items-center py-1"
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
          <div className="flex w-full items-start justify-end space-x-2">
            <div className="relative inline-block">
              <div className="flex justify-end w-full">
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="py-[0.25rem] px-3 text-xs bg-gray-100 hover:bg-gray-200 border border-gray-300 rounded-l-md flex items-center space-x-2 transition-colors"
                >
                  <FontAwesomeIcon icon={faFilter} className="text-gray-500" />
                  <span>Filter</span>
                  {appliedFilterKeys.length > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold bg-indigo-600 text-white rounded-full">
                      {appliedFilterKeys.length}
                    </span>
                  )}
                </button>
                <button
                  onClick={handleClearAllFilters}
                  className="py-[0.25rem] px-3 bg-gray-100 hover:bg-gray-200 border-y border-r border-gray-300 rounded-r-md text-gray-500 transition-colors"
                >
                  ✕
                </button>
              </div>
              {showDropdown && (
                <FilterDropdown
                  filterableFields={filterableFields}
                  filterRows={filterRows}
                  onSetFilterRows={setFilterRows}
                  onApplyFilters={handleApplyFilters}
                  onClose={() => setShowDropdown(false)}
                  appliedFilterKeys={appliedFilterKeys}
                  currentFilters={filters}
                />
              )}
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
          </div>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex flex-wrap gap-1.5 px-4 pb-3">
          {appliedFilterKeys.map((key) => {
            const f = filters[key];
            const label =
              key === "docstatus"
                ? "Status"
                : config?.fields?.find((sf) => sf.fieldname === key)?.label ||
                  key;
            const opLabel =
              key === "docstatus"
                ? ""
                : f?.operator === "="
                  ? "="
                  : f?.operator === "like"
                    ? "contains"
                    : f?.operator || "";
            const displayVal =
              key === "docstatus"
                ? { 0: "Draft", 1: "Submitted", 2: "Cancelled" }[f?.value] ||
                  f?.value
                : f?.value;
            return (
              <span
                key={key}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full"
              >
                <span className="font-semibold">{label}</span>
                {opLabel && <span className="text-indigo-400">{opLabel}</span>}
                <span>{displayVal}</span>
                <button
                  onClick={() => handleRemoveFilter(key)}
                  className="ml-0.5 hover:text-red-500"
                >
                  <FontAwesomeIcon icon={faTimes} className="h-2.5 w-2.5" />
                </button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FilterBar;
