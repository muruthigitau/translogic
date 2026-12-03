import Pagination from "@/components/list/Pagination";
import TableTemplate from "@/components/list/TableTemplate";
import { useData } from "@/contexts/DataContext";
import { useNavbar } from "@/contexts/NavbarContext";
import { useFrappeGetCall, useFrappePostCall } from "frappe-react-sdk";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";

const DoctypeListTable = ({
  doctypeName,
  title,
  searchFields,
  searchPlaceholder,
}) => {
  const { setData } = useData();
  const params = useParams();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { updateDashboardText, updatePageInfo } = useNavbar();
  const currentDoctype = doctypeName || params.slug;

  const [tableConfig, setTableConfig] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const [totalPages, setTotalPages] = useState(0);
  const [totalEntries, setTotalEntries] = useState(0);
  const [loading, setLoading] = useState(true);
  const [listFields, setListFields] = useState([]);
  const [isSubmittable, setIsSubmittable] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const text = title || currentDoctype;
    if (!text) return;
    updateDashboardText(text);
    updatePageInfo({ text, link: location.pathname });
  }, [
    title,
    currentDoctype,
    location.pathname,
    updateDashboardText,
    updatePageInfo,
  ]);

  const [activeFilters, setActiveFilters] = useState({});
  const [orderBy, setOrderBy] = useState(
    `\`tab${currentDoctype}\`.\`modified\` desc`,
  );

  const { data: docTypeSchema, error: schemaError } = useFrappeGetCall(
    "frappe.desk.form.load.getdoctype",
    { doctype: currentDoctype },
    currentDoctype ? `doctype-schema-${currentDoctype}` : null,
  );

  const buildFrappeFiltersArray = () => {
    const frappeFilters = [];
    Object.keys(activeFilters).forEach((key) => {
      const item = activeFilters[key];
      if (!item || item.value === "" || item.value === null || item.value === undefined) return;
      
      let op = item.operator || "like";
      let val = item.value;
      let filterDoctype = currentDoctype;
      let fieldKey = key;

      // Handle dot-notation for child table filters like "Sales Invoice Item.sales_order"
      if (key.includes(".")) {
        filterDoctype = key.split(".")[0];
        fieldKey = key.split(".")[1];
      }

      // Handle comma-separated name list for "in" operator
      if (fieldKey === "name" && typeof val === "string" && val.includes(",") && !val.includes("%")) {
        const names = val.split(",").map((s) => s.trim()).filter(Boolean);
        if (names.length > 1) { frappeFilters.push([filterDoctype, "name", "in", names]); return; }
      }

      // Handle JSON array values from URL params
      if (typeof val === "string" && val.startsWith("[") && val.endsWith("]")) {
        try {
          const parsed = JSON.parse(val);
          if (Array.isArray(parsed)) {
            if (Array.isArray(parsed[0])) { parsed.forEach((inner) => frappeFilters.push([filterDoctype, fieldKey, inner[0], inner[1]])); return; }
            if (parsed.length === 2) { frappeFilters.push([filterDoctype, fieldKey, parsed[0], parsed[1]]); return; }
          }
        } catch { /* not valid JSON */ }
      }

      // Map operators to Frappe-style operators
      // Frappe uses: =, like, in, >, <, >=, <=, !=
      if (op === "equals" || op === "=" || op === "value") { op = "="; }
      else if (op === "__icontains" || op === "contains") {
        op = "like";
        if (typeof val === "string" && !val.includes("%")) val = `%${val}%`;
      }
      else if (op === "like") {
        if (typeof val === "string" && !val.includes("%")) val = `%${val}%`;
      }
      else if (op === "__starts_with") { op = "like"; val = `${val}%`; }
      else if (op === "__ends_with") { op = "like"; val = `%${val}`; }
      else if (op === "not like") { /* keep as is */ }
      else if (op === "not in") { /* keep as is */ }
      else if (op === "!=") { /* keep as is */ }

      frappeFilters.push([filterDoctype, fieldKey, op, val]);
    });
    return frappeFilters;
  };

  const parsedFiltersArray = buildFrappeFiltersArray();

  const resolvedSearchFields = useMemo(() => {
    if (searchFields?.length) return searchFields;
    const meta = docTypeSchema?.docs?.[0];
    if (!meta) return ["name"];
    const fields = new Set(["name"]);
    if (meta.title_field) fields.add(meta.title_field);
    (meta.search_fields || "")
      .split(",")
      .map((field) => field.trim())
      .filter(Boolean)
      .forEach((field) => fields.add(field));
    (meta.fields || [])
      .filter((field) => field.in_global_search)
      .forEach((field) => fields.add(field.fieldname));
    return [...fields];
  }, [docTypeSchema, searchFields]);

  const searchOrFilters = useMemo(() => {
    const term = debouncedSearch.trim();
    if (!term) return [];
    return resolvedSearchFields.map((field) => [
      currentDoctype,
      field,
      "like",
      `%${term}%`,
    ]);
  }, [currentDoctype, debouncedSearch, resolvedSearchFields]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const {
    call: fetchListData,
    result: listResult,
    loading: listLoading,
    error: listError,
  } = useFrappePostCall("frappe.desk.reportview.get");

  const {
    data: countData,
    error: countError,
    mutate: refetchCount,
  } = useFrappeGetCall(
    "frappe.desk.reportview.get_count",
    {
      doctype: currentDoctype,
      filters: JSON.stringify(parsedFiltersArray),
      or_filters: JSON.stringify(searchOrFilters),
      fields: JSON.stringify([]),
      distinct: false,
    },
    currentDoctype
      ? `reportview-count-${currentDoctype}-${JSON.stringify(
          parsedFiltersArray,
        )}-${JSON.stringify(searchOrFilters)}`
      : null,
  );

  const executeDataFetch = async () => {
    if (
      !currentDoctype ||
      typeof fetchListData !== "function" ||
      listFields.length === 0
    )
      return;

    const formattedFields = listFields.map(
      (field) => `\`tab${currentDoctype}\`.\`${field}\``,
    );

    try {
      await fetchListData({
        doctype: currentDoctype,
        fields: formattedFields,
        filters: parsedFiltersArray,
        or_filters: searchOrFilters,
        order_by: orderBy,
        start: (currentPage - 1) * itemsPerPage,
        page_length: itemsPerPage === 0 ? 999999 : itemsPerPage,
        view: "List",
        with_comment_count: 1,
      });
    } catch (err) {}
  };

  useEffect(() => {
    if (schemaError) {
      toast.error(
        `Failed to load doctype metadata schema: ${schemaError.message}`,
      );
      return;
    }

    if (docTypeSchema?.docs?.[0]) {
      const meta = docTypeSchema.docs[0];
      const fields = meta.fields || [];

      setIsSubmittable(meta.is_submittable === 1);

      const inListViewFields =
        fields.filter((f) => f.in_list_view === 1).map((f) => f.fieldname) ||
        [];
      const fieldsSet = new Set(inListViewFields);
      fieldsSet.add("name");
      fieldsSet.add("creation");
      fieldsSet.add("modified");
      fieldsSet.add("idx");
      fieldsSet.add("owner");
      fieldsSet.add("modified_by");

      if (meta.is_submittable === 1) {
        fieldsSet.add("docstatus");
      }

      const fieldsToFetch = Array.from(fieldsSet);

      const filterableFields = fields.filter(
        (f) => f.in_filter === 1 || f.in_standard_filter === 1,
      );

      // Collect all filterable field names for matching
      const filterableFieldNames = new Set(filterableFields.map((f) => f.fieldname));
      filterableFieldNames.add("name");
      if (meta.is_submittable === 1) filterableFieldNames.add("docstatus");

      const initialFilters = {};

      // Helper to use Frappe-compatible operators from the start
      const frappeOp = (fieldtype) => {
        if (fieldtype === "Link" || fieldtype === "Select" || fieldtype === "Check") return "=";
        return "like";
      };

      // 1. First populate from filterable + standard fields
      filterableFields.forEach((f) => {
        const urlVal = searchParams.get(f.fieldname);
        initialFilters[f.fieldname] = {
          value: urlVal !== null ? urlVal : "",
          operator: frappeOp(f.fieldtype),
        };
      });

      // 2. Capture ALL URL params, even if not in standard filter list
      for (const [key, value] of searchParams.entries()) {
        if (key === "page" || key === "sort" || key === "order" || key === "ps") continue;
        if (!initialFilters[key]) {
          const isChildTableFilter = key.includes(".");
          const matchingField = fields.find((f) => f.fieldname === key);
          if (matchingField) {
            initialFilters[key] = {
              value: value || "",
              operator: frappeOp(matchingField.fieldtype),
            };
          } else if (isChildTableFilter && value) {
            initialFilters[key] = { value: value || "", operator: "=" };
          } else if (value && !key.startsWith("_")) {
            initialFilters[key] = { value: value || "", operator: "like" };
          }
        }
      }

      if (!initialFilters["name"]) {
        const urlName = searchParams.get("name");
        initialFilters["name"] = {
          value: urlName || "",
          operator: urlName && urlName.includes(",") ? "in" : "like",
        };
      }

      if (meta.is_submittable === 1 && !initialFilters["docstatus"]) {
        const urlDocstatus = searchParams.get("docstatus");
        initialFilters["docstatus"] = {
          value: urlDocstatus || "",
          operator: "=",
        };
      }

      setListFields(fieldsToFetch);
      setActiveFilters(initialFilters);
      setTableConfig({
        fields: fields,
        filterableFields: filterableFields,
        title: meta.name,
        is_submittable: meta.is_submittable,
      });
      setLoading(false);
    }
  }, [docTypeSchema, schemaError]);

  useEffect(() => {
    if (!loading) {
      const paramsObj = {};
      Object.keys(activeFilters).forEach((key) => {
        const filterItem = activeFilters[key];
        if (
          filterItem &&
          filterItem.value !== "" &&
          filterItem.value !== null &&
          filterItem.value !== undefined
        ) {
          paramsObj[key] = filterItem.value;
        }
      });
      // Preserve any original URL params that are not managed by activeFilters
      // (e.g., child-table dot-notation params, or params that got cleared)
      for (const [key, value] of searchParams.entries()) {
        if (key === "page" || key === "sort" || key === "order" || key === "ps") continue;
        if (!paramsObj[key] && !activeFilters[key]) {
          // Keep original URL params that are not part of activeFilters
          const isChildTableFilter = key.includes(".");
          if (isChildTableFilter && value) {
            paramsObj[key] = value;
          }
        }
      }
      setSearchParams(paramsObj, { replace: true });
    }
  }, [activeFilters, loading, setSearchParams]);

  useEffect(() => {
    if (listFields.length > 0 && !loading) {
      executeDataFetch();
    }
  }, [
    currentDoctype,
    currentPage,
    itemsPerPage,
    activeFilters,
    listFields,
    orderBy,
    searchOrFilters,
  ]);

  useEffect(() => {
    if (countError) {
      toast.error(`Failed to fetch record count: ${countError.message}`);
      return;
    }

    if (countData?.message !== undefined) {
      const total = countData.message || 0;
      setTotalEntries(total);
      const effectivePageSize = itemsPerPage === 0 ? total || 1 : itemsPerPage;
      setTotalPages(Math.ceil(total / effectivePageSize) || 1);
    }
  }, [countData, countError, itemsPerPage]);

  useEffect(() => {
    if (listError) {
      setData([]);
      return;
    }

    if (listResult?.message) {
      const { keys, values } = listResult.message;
      if (keys && Array.isArray(values)) {
        const transformedData = values.map((row) =>
          keys.reduce((acc, key, index) => {
            acc[key] = row[index];
            return acc;
          }, {}),
        );
        setData(transformedData);
      } else {
        setData([]);
      }
    }
  }, [listResult, listError, setData]);

  useEffect(() => {
    if (currentDoctype && !loading) {
      refetchCount();
    }
  }, [currentDoctype, activeFilters, searchOrFilters, loading, refetchCount]);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const handleItemsPerPageChange = (items) => {
    setItemsPerPage(items);
    setCurrentPage(1);
  };

  const handleFilterChange = (fieldname, operator, value) => {
    if (fieldname === "_sort_field") {
      setOrderBy((prev) => {
        const currentOrder = prev.includes("desc") ? "desc" : "asc";
        return `\`tab${currentDoctype}\`.\`${value}\` ${currentOrder}`;
      });
      return;
    }
    if (fieldname === "_sort_order") {
      setOrderBy((prev) => {
        const currentField = prev.split(" ")[0];
        return `${currentField} ${value}`;
      });
      return;
    }

    setActiveFilters((prev) => ({
      ...prev,
      [fieldname]: { operator, value },
    }));
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    const cleared = {};
    // Keep name filter with empty value
    cleared["name"] = { value: "", operator: "like" };
    if (isSubmittable) {
      cleared["docstatus"] = { value: "", operator: "=" };
    }
    setActiveFilters(cleared);
    setCurrentPage(1);
  };

  const applyFilters = () => {
    executeDataFetch();
    refetchCount();
  };

  const refresh = () => {
    executeDataFetch();
    refetchCount();
  };

  const getTableData = () => {
    if (!listResult?.message) return [];
    const { keys, values } = listResult.message;
    if (!keys || !Array.isArray(values)) return [];
    return values.map((row) =>
      keys.reduce((acc, key, index) => {
        acc[key] = row[index];
        return acc;
      }, {}),
    );
  };

  if (!currentDoctype) {
    return <div className="p-4 text-center">No Document Type specified.</div>;
  }

  if (loading) {
    return <div className="p-4 text-center">Loading...</div>;
  }

  const tableData = getTableData();

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-slate-50 p-0 md:p-4">
      <div className="flex min-h-0 w-full flex-grow flex-col gap-y-0 md:gap-y-3">
        <TableTemplate
          tableConfig={tableConfig}
          data={tableData}
          activeFilters={activeFilters}
          handleFilterChange={handleFilterChange}
          handleClearFilters={handleClearFilters}
          applyFilters={applyFilters}
          refresh={refresh}
          title={title}
          doctype={currentDoctype}
          isSubmittable={isSubmittable}
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          searchPlaceholder={
            searchPlaceholder || `Search ${title || currentDoctype}`
          }
          totalEntries={totalEntries}
        />
        {tableData && tableData.length > 0 && (
          <div className="pt-2 flex-shrink-0 overflow-x-auto border-t border-gray-100 bg-slate-50 px-3 no-scrollbar md:px-0">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              itemsPerPage={itemsPerPage}
              onItemsPerPageChange={handleItemsPerPageChange}
              total_entries={totalEntries}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctypeListTable;
