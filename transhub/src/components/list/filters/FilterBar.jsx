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
  faChevronDown,
  faFilter,
  faMagnifyingGlass,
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
import useIsMobile from "@/hooks/useIsMobile";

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
  searchValue = "",
  onSearchChange,
  searchPlaceholder = "Search",
  totalEntries = 0,
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filterRows, setFilterRows] = useState([]);
  const [sortField, setSortField] = useState("");
  const [sortOrder, setSortOrder] = useState("desc");

  const { openModal } = useModal();
  const isMobile = useIsMobile();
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
    ...standardFilterFields.map((f) => f.fieldname),
    "docstatus",
  ].filter((k) => filterKeys.includes(k));

  const hasActiveFilters = appliedFilterKeys.length > 0;

  return (
    <div className="flex flex-col bg-white border-b border-gray-100">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2.5 md:px-4 md:pt-3">
        <div className="min-w-0">
          <h1 className="truncate text-base font-bold tracking-tight text-slate-800 md:text-xl">
            {title || config?.name}
          </h1>
          <p className="text-[11px] text-slate-500 md:text-xs">
            {totalEntries} record{totalEntries === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CustomButton
            className="!items-center py-1"
            icon={faRefresh}
            onClick={refresh}
          />
          <button
            type="button"
            onClick={handleBulkDeleteProceed}
            disabled={!selectedRows.length}
            title="Delete selected"
            className={`hidden sm:block ${
              !selectedRows.length ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            <DeleteButton />
          </button>
          <button type="button" onClick={handleAddButtonClick}>
            <PrimaryButton1
              text={
                isMobile
                  ? "+ New"
                  : `+ Add ${title || config?.name}`
              }
            />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-3 py-2 md:px-4 md:py-3">
        {onSearchChange ? (
          <div className="relative w-full min-w-[200px] flex-1 md:max-w-xl">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={searchValue}
              placeholder={searchPlaceholder}
              onChange={(event) => onSearchChange(event.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-9 text-base text-slate-700 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100 md:text-sm"
            />
            {searchValue ? (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <FontAwesomeIcon icon={faTimes} className="h-3 w-3" />
              </button>
            ) : null}
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setShowFilters((open) => !open)}
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
            showFilters || appliedFilterKeys.length > 0
              ? "border-purple-200 bg-purple-50 text-purple-700"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          <FontAwesomeIcon icon={faFilter} />
          <span>Filters</span>
          {appliedFilterKeys.length > 0 && (
            <span className="rounded-full bg-purple-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {appliedFilterKeys.length}
            </span>
          )}
          <FontAwesomeIcon
            icon={faChevronDown}
            className={`text-[10px] transition-transform ${
              showFilters ? "rotate-180" : ""
            }`}
          />
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClearAllFilters}
            className="text-xs font-semibold text-slate-500 transition-colors hover:text-rose-600"
          >
            Clear
          </button>
        )}
      </div>
      {showFilters && (
        <div className="border-t border-gray-100 bg-slate-50/70 px-4 py-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Filter records
            </p>
            <button
              type="button"
              onClick={handleClearAllFilters}
              className="text-xs font-semibold text-slate-500 transition-colors hover:text-rose-600"
            >
              Reset all
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {orderedFilterKeys.length > 0 ? (
              orderedFilterKeys.map((filterKey) => (
                <div
                  className="flex min-w-0 flex-col text-[12px]"
                  key={filterKey}
                >
                  {getFieldComponent(filterKey, filters[filterKey])}
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400">
                No standard filters. Use “Add filter” to filter on any field.
              </p>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-slate-200/70 pt-3">
            <div className="relative inline-block">
              <button
                type="button"
                onClick={() => setShowDropdown(!showDropdown)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
              >
                <FontAwesomeIcon icon={faFilter} className="text-slate-400" />
                Add filter
                <FontAwesomeIcon
                  icon={faChevronDown}
                  className="text-[10px] text-slate-400"
                />
              </button>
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

            <div className="min-w-[240px] flex-1">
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
      )}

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
