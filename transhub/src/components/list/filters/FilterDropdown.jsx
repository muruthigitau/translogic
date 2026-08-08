/**
 * FilterDropdown – Frappe-style multi-row filter builder popover.
 * Ported from nppos FilterDropdown approach.
 * Shows ALL filters as editable rows with Field, Condition, and Value columns.
 */

import { faPlus, faTimes } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRef, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Select from "react-select";
import LinkField from "@/components/fields/LinkField";

const matchOptions = [
  { value: "=", label: "Equals" },
  { value: "like", label: "Contains" },
  { value: "__starts_with", label: "Starts With" },
  { value: "__ends_with", label: "Ends With" },
  { value: ">", label: "Greater Than" },
  { value: "<", label: "Less Than" },
  { value: ">=", label: "Greater or Equal" },
  { value: "<=", label: "Less or Equal" },
];

/** Returns appropriate operators for a given fieldtype */
const getOperatorsForFieldtype = (fieldtype) => {
  if (["Select", "Link", "Check"].includes(fieldtype)) {
    return matchOptions.filter((o) => o.value === "=");
  }
  if (["Int", "Float", "Currency", "Percent", "Duration"].includes(fieldtype)) {
    return matchOptions;
  }
  if (["Date", "Datetime", "Time"].includes(fieldtype)) {
    return matchOptions.filter((o) => ["=", ">", "<", ">=", "<="].includes(o.value));
  }
  return matchOptions;
};

const FilterDropdown = ({
  filterableFields,
  filterRows,
  onSetFilterRows,
  onApplyFilters,
  onClose,
  appliedFilterKeys,
  currentFilters = {},
}) => {
  const dropdownRef = useRef(null);

  // Close on outside click - ignore clicks inside portal dropdowns
  useEffect(() => {
    if (!dropdownRef.current) return;

    const handleMousedown = (event) => {
      if (!dropdownRef.current) return;
      if (dropdownRef.current.contains(event.target)) return;
      
      // Check if click target is inside any portal element
      let target = event.target;
      while (target && target !== document.body) {
        if (target.classList) {
          if (target.classList.contains('custom-select__menu') ||
              target.classList.contains('custom-select__menu-list') ||
              target.classList.contains('custom-select__option') ||
              target.classList.contains('dropdown-item') ||
              (target.hasAttribute && target.hasAttribute('data-portal'))) {
            return;
          }
        }
        target = target.parentElement;
      }
      onClose();
    };
    // Use a small delay so the current event loop (trigger button click) finishes first
    requestAnimationFrame(() => {
      document.addEventListener("mousedown", handleMousedown);
    });
    
    return () => {
      document.removeEventListener("mousedown", handleMousedown);
    };
  }, [onClose]);

  // Pre-populate filter rows with currently active filters on mount
  useEffect(() => {
    if (appliedFilterKeys && appliedFilterKeys.length > 0) {
      const prefillRows = appliedFilterKeys.map((key) => {
        const existingFilter = currentFilters[key] || {};
        return {
          fieldname: key,
          operator: existingFilter.operator || "like",
          value: existingFilter.value || "",
          fieldtype: existingFilter.fieldtype || "Data",
        };
      });
      if (filterRows.length === 0 || (filterRows.length === 1 && !filterRows[0].fieldname)) {
        onSetFilterRows(prefillRows);
      }
    } else if (filterRows.length === 0) {
      onSetFilterRows([{ fieldname: "", operator: "like", value: "", fieldtype: "Data" }]);
    }
  }, []);

  const updateRow = (index, patch) => {
    onSetFilterRows(filterRows.map((f, i) => (i === index ? { ...f, ...patch } : f)));
  };

  const removeRow = (index) => {
    onSetFilterRows(filterRows.filter((_, i) => i !== index));
  };

  const addRow = () => {
    onSetFilterRows([
      ...filterRows,
      { fieldname: "", operator: "like", value: "", fieldtype: "Data" },
    ]);
  };

  const handleFieldChange = (index, fieldname) => {
    // Handle dot-notation for child table fields: "Sales Invoice Item.sales_order"
    const fc = fieldname && fieldname.includes(".")
      ? null // Child table fields don't have direct config in parent fields
      : filterableFields.find((f) => f.fieldname === fieldname);
    updateRow(index, {
      fieldname,
      operator: fc?.fieldtype === "Select" || fc?.fieldtype === "Link" ? "=" : "like",
      value: "",
      fieldtype: fc?.fieldtype || "Data",
    });
  };

  const getFieldConfig = (fieldname) => {
    if (!fieldname) return null;
    // Handle dot-notation for child table fields
    if (fieldname.includes(".")) {
      // Extract the child table doctype and field
      const parts = fieldname.split(".");
      // Look for a Table field matching the child doctype in filterableFields
      const tableField = filterableFields.find((f) => f.options === parts[0]);
      if (tableField) {
        return { fieldtype: "Data", label: parts[1] };
      }
      return { fieldtype: "Data", label: parts[1] };
    }
    return filterableFields.find((f) => f.fieldname === fieldname);
  };

  const [menuPortalTarget, setMenuPortalTarget] = useState(null);
  const [childTableFields, setChildTableFields] = useState([]);
  const [loadingChildFields, setLoadingChildFields] = useState(false);

  useEffect(() => {
    setMenuPortalTarget(document.body);
  }, []);

  // Load child table field definitions on mount
  // FilterDropdown receives filterableFields which includes Table fields with options
  // pointing to child doctype names. We fetch those child doctype schemas to get their fields.
  useEffect(() => {
    const childDoctypes = (filterableFields || [])
      .filter((f) => f.fieldtype === "Table" && f.options && typeof f.options === "string")
      .map((f) => f.options);
    
    if (childDoctypes.length === 0) return;
    
    setLoadingChildFields(true);
    const fetchChildFields = async () => {
      const results = [];
      for (const ct of childDoctypes) {
        try {
          const res = await fetch("/api/method/frappe.desk.form.load.getdoctype", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ doctype: ct, with_parent: 1 }),
          });
          const data = await res.json();
          const allDocs = data?.message?.docs || data?.docs || [];
          const targetMeta = allDocs[0];
          if (targetMeta?.fields) {
            targetMeta.fields.forEach((childField) => {
              if (!childField.fieldtype?.includes("Break") && !childField.hidden) {
                results.push({
                  value: `${ct}.${childField.fieldname}`,
                  label: `${childField.label || childField.fieldname} [${ct}]`,
                  fieldtype: childField.fieldtype,
                  isChildTableField: true,
                });
              }
            });
          }
        } catch {}
      }
      setChildTableFields(results);
      setLoadingChildFields(false);
    };
    fetchChildFields();
  }, []);

  // Build available fields from main fields + child table fields
  const availableFields = [
    ...(filterableFields || []).map((f) => ({
      value: f.fieldname,
      label: f.label || f.fieldname,
      fieldtype: f.fieldtype,
    })),
    ...childTableFields,
  ];

  const getAvailableFields = () => availableFields || [];

  return (
    <div
      ref={dropdownRef}
      className="absolute right-0 mt-2 w-[600px] max-w-[90vw] bg-white shadow-lg rounded-lg border border-gray-200 z-[9999]"
      style={{ top: "100%" }}
    >
      <div className="p-4 pb-2">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-gray-700">Filters</p>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600">
            <FontAwesomeIcon icon={faTimes} className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
          {filterRows.map((pf, index) => {
            const fc = getFieldConfig(pf.fieldname);
            const isApplied = appliedFilterKeys.includes(pf.fieldname);
            return (
              <div key={index} className={`flex items-start gap-2 p-2 border rounded-md ${isApplied ? "border-indigo-300 bg-indigo-50/30" : "border-gray-200"}`}>
                <div className="flex-1 min-w-0">
                  <label className="text-[9px] uppercase text-gray-500 font-semibold tracking-wider mb-0.5 block">Field</label>
                  <Select
                    options={getAvailableFields()}
                    value={pf.fieldname ? availableFields.find((f) => f.value === pf.fieldname) || null : null}
                    onChange={(selected) => handleFieldChange(index, selected?.value || "")}
                    placeholder="Select field"
                    className="text-xs w-full"
                    classNamePrefix="custom-select"
                    isClearable
                    getOptionLabel={(o) => o.label}
                    getOptionValue={(o) => o.value}
                    noOptionsMessage={() => "No fields available"}
                    menuPortalTarget={menuPortalTarget}
                    styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
                  />
                </div>

                {pf.fieldname && (
                  <>
                    <div className="flex-1 min-w-0">
                      <label className="text-[9px] uppercase text-gray-500 font-semibold tracking-wider mb-0.5 block">Condition</label>
                      <Select
                        options={getOperatorsForFieldtype(pf.fieldtype)}
                        value={getOperatorsForFieldtype(pf.fieldtype).find((o) => o.value === pf.operator) || null}
                        onChange={(selected) => updateRow(index, { operator: selected?.value || "like" })}
                        className="text-xs w-full"
                        classNamePrefix="custom-select"
                        menuPortalTarget={menuPortalTarget}
                        styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <label className="text-[9px] uppercase text-gray-500 font-semibold tracking-wider mb-0.5 block">Value</label>
                      {pf.fieldtype === "Select" && fc ? (
                        <Select
                          options={(typeof fc.options === "string"
                            ? fc.options.split("\n").filter(Boolean)
                            : Array.isArray(fc.options) ? fc.options : []
                          ).map((opt) => {
                            const val = typeof opt === "string" ? opt : opt.value;
                            return { value: val, label: typeof opt === "string" ? opt.replace(/_/g, " ") : opt.label || opt.value };
                          })}
                          value={pf.value ? { value: pf.value, label: pf.value.replace(/_/g, " ") } : null}
                          onChange={(selected) => updateRow(index, { value: selected?.value || "" })}
                          placeholder="Select"
                          className="text-xs w-full"
                          classNamePrefix="custom-select"
                          isClearable
                          menuPortalTarget={menuPortalTarget}
                          styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
                        />
                      ) : pf.fieldtype === "Link" && fc ? (
                        <div className="py-[0.15rem] px-1 border rounded bg-white">
                          <LinkField
                            field={fc}
                            value={pf.value}
                            placeholder="Search..."
                            onChange={(val) => updateRow(index, { value: val || "" })}
                          />
                        </div>
                      ) : (
                        <input
                          type={["Int", "Float", "Currency", "Percent"].includes(pf.fieldtype) ? "number" : "text"}
                          value={pf.value}
                          onChange={(e) => updateRow(index, { value: e.target.value })}
                          placeholder="Value..."
                          className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                        />
                      )}
                    </div>
                  </>
                )}

                <button onClick={() => removeRow(index)} className="mt-5 p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 shrink-0" title="Remove filter">
                  <FontAwesomeIcon icon={faTimes} className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>

        <button onClick={addRow} className="mt-2 text-xs text-gray-500 hover:text-gray-700 flex items-center gap-1 py-1 px-2 rounded hover:bg-gray-50 w-full">
          <FontAwesomeIcon icon={faPlus} className="h-3 w-3" />
          Add another filter
        </button>
      </div>

      <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-100 bg-gray-50 rounded-b-lg">
        <button onClick={onClose} className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50">Cancel</button>
        <button
          onClick={() => { onApplyFilters(); onClose(); }}
          disabled={filterRows.every((f) => !f.fieldname || !f.value)}
          className={`px-3 py-1.5 text-xs font-medium text-white rounded-md ${
            filterRows.every((f) => !f.fieldname || !f.value)
              ? "bg-gray-300 cursor-not-allowed"
              : "bg-indigo-600 hover:bg-indigo-700"
          }`}
        >
          Apply Filters
        </button>
      </div>
    </div>
  );
};

export default FilterDropdown;