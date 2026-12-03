import ToastTemplates from "@/components/common/toast/ToastTemplates";
import MobileCardList from "@/components/mobile/MobileCardList";
import { useData } from "@/contexts/DataContext";
import { useModal } from "@/contexts/ModalContext";
import useIsMobile from "@/hooks/useIsMobile";
import { deleteSelectedRows } from "@/utils/tableUtils";
import { FileText, Plus } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import FilterBar from "../filters/FilterBar";
import TableBody from "./TableBody";
import TableHead from "./TableHead";

const TableTemplate = ({
  tableConfig,
  data,
  filters,
  activeFilters,
  handleFilterChange,
  handleClearFilters,
  applyFilters,
  refresh,
  title,
  doctype,
  isSubmittable,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  totalEntries,
}) => {
  const [selectedRows, setSelectedRows] = useState([]);
  const [selectedRowsData, setSelectedRowsData] = useState([]);
  const [form, setForm] = useState([]);
  const [isQuickEntryModalOpen, setIsQuickEntryModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const { openModal } = useModal();
  const { setLoading } = useData();
  const isMobile = useIsMobile();

  const navigate = useNavigate();
  const location = useLocation();

  const currentPathWithoutParams = location.pathname;

  const newPath = currentPathWithoutParams.endsWith("/")
    ? `${currentPathWithoutParams}new`
    : `${currentPathWithoutParams}/new`;

  const handleSelectAll = () => {
    if (selectedRows.length === data.length) {
      setSelectedRows([]);
      setSelectedRowsData([]);
    } else {
      setSelectedRows(data.map((item) => item.id || item.name));
      setSelectedRowsData(data.map((item) => item));
    }
  };

  const handleSelectRow = (id) => {
    if (selectedRows.includes(id)) {
      setSelectedRows(selectedRows.filter((rowId) => rowId !== id));
      setSelectedRowsData(
        selectedRowsData.filter((row) => (row.id || row.name) !== id),
      );
    } else {
      setSelectedRows([...selectedRows, id]);
      setSelectedRowsData([
        ...selectedRowsData,
        data.find((row) => (row.id || row.name) === id),
      ]);
    }
  };

  const onEdit = (item) => {};

  const onDeleteCallback = (item) => {};

  const handlePrint = () => {
    const filteredData = data.filter((item) =>
      selectedRows.includes(item.id || item.name),
    );
    setForm(filteredData);
    setIsPrintModalOpen(true);
  };

  const handleExcelExport = () => {
    setIsExportModalOpen(true);
  };

  const handleDelete = async () => {
    try {
      await deleteSelectedRows(
        tableConfig,
        selectedRows,
        openModal,
        setLoading,
        refresh,
      );
    } catch (error) {
      console.error("Error deleting selected rows:", error);
      ToastTemplates.error(
        "An error occurred while deleting the selected rows.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAddButtonClick = () => {
    if (tableConfig?.quick_entry) {
      setIsQuickEntryModalOpen(true);
    } else {
      navigate(newPath);
    }
  };

  const fields =
    tableConfig?.fields?.filter(
      (field) => field.in_list_view || field.in_list_view === 1,
    ) || [];

  const firstField = {
    id: "name",
    fieldname: "name",
    name: "ID",
    type: "text",
  };

  let updatedFields = fields?.some(
    (field) =>
      field.id === "id" ||
      field.fieldname === "id" ||
      field.id === "name" ||
      field.fieldname === "name",
  )
    ? fields
    : [
        firstField,
        ...fields.filter(
          (field) =>
            field.id !== "id" &&
            field.fieldname !== "id" &&
            field.id !== "name" &&
            field.fieldname !== "name",
        ),
      ];

  if (isSubmittable) {
    const docstatusField = {
      id: "docstatus",
      fieldname: "docstatus",
      name: "Status",
      type: "text",
    };
    const docstatusIndex = updatedFields.findIndex(
      (f) => f.fieldname === "docstatus" || f.id === "docstatus",
    );
    if (docstatusIndex > 0) {
      updatedFields.splice(docstatusIndex, 1);
    }
    updatedFields = [firstField, docstatusField, ...updatedFields.slice(1)];
  }

  const hasActiveFilters = Object.values(activeFilters || {}).some(
    (filter) =>
      filter &&
      filter.value !== "" &&
      filter.value !== null &&
      filter.value !== undefined,
  );

  const formatDocTypeSingular = (name) => {
    if (!name) return "Record";
    return name;
  };

  const singularLabel = formatDocTypeSingular(doctype || tableConfig?.name);

  return (
    <>
      <div className="flex flex-col bg-white w-full min-w-0 rounded-md shadow-soft-xl border border-gray-200 flex-grow min-h-0 overflow-hidden">
        <div className="flex flex-col w-full bg-white min-w-0 h-full overflow-hidden">
          <div className="flex-shrink-0">
            <FilterBar
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              handleClearFilters={handleClearFilters}
              config={tableConfig}
              applyFilters={applyFilters}
              title={title || tableConfig?.name}
              handleAddButtonClick={handleAddButtonClick}
              refresh={refresh}
              selectedRows={selectedRowsData}
              doctype={doctype}
              isSubmittable={isSubmittable}
              searchValue={searchValue}
              onSearchChange={onSearchChange}
              searchPlaceholder={searchPlaceholder}
              totalEntries={totalEntries}
            />
          </div>
          <div className="relative flex flex-col min-w-0 bg-white w-full flex-grow min-h-0 overflow-hidden">
            <div className="flex-auto px-0 pt-0 text-[13px] bg-white w-full min-w-0 h-full flex flex-col overflow-hidden">
              <div
                className={
                  isMobile
                    ? "relative min-w-0 w-full flex-grow min-h-0 overflow-y-auto overscroll-contain bg-slate-50"
                    : "px-0 overflow-auto relative !bg-white w-full border border-slate-200 rounded min-w-0 flex flex-col flex-grow min-h-0"
                }
              >
                {isMobile ? (
                  <MobileCardList
                    data={data || []}
                    updatedFields={updatedFields}
                    currentPathWithoutParams={currentPathWithoutParams}
                    doctype={doctype}
                    isSubmittable={isSubmittable}
                    setLoading={setLoading}
                    refresh={refresh}
                  />
                ) : (
                  <table className="items-center table-fixed min-w-full align-top border-gray-200 text-slate-500 border-collapse">
                    <TableHead
                      updatedFields={updatedFields}
                      data={data || []}
                      handleSelectAll={handleSelectAll}
                      selectedRows={selectedRows}
                      isSubmittable={isSubmittable}
                    />
                    {data && data.length > 0 && (
                      <TableBody
                        data={data}
                        updatedFields={updatedFields}
                        selectedRows={selectedRows}
                        handleSelectRow={handleSelectRow}
                        currentPathWithoutParams={currentPathWithoutParams}
                        onEdit={onEdit}
                        onDeleteCallback={onDeleteCallback}
                        setLoading={setLoading}
                        refresh={refresh}
                        doctype={doctype}
                        isSubmittable={isSubmittable}
                      />
                    )}
                  </table>
                )}

                {(!data || data.length === 0) && (
                  <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-white min-h-[320px] w-full self-center">
                    <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl text-slate-400 mb-3.5 shadow-sm">
                      <FileText className="w-7 h-7 stroke-[1.5]" />
                    </div>

                    <p className="text-sm font-medium text-slate-700 max-w-sm leading-relaxed">
                      {hasActiveFilters
                        ? `No ${doctype || tableConfig?.name || "records"} found with matching filters.`
                        : `You haven't created a ${singularLabel} yet.`}
                    </p>

                    {hasActiveFilters && (
                      <button
                        onClick={handleClearFilters}
                        className="mt-1 text-xs text-purple-600 hover:text-purple-700 font-medium transition-colors"
                      >
                        Clear filters to see all{" "}
                        {doctype || tableConfig?.name || "records"}.
                      </button>
                    )}

                    <button
                      onClick={handleAddButtonClick}
                      className="mt-5 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all hover:shadow active:scale-[0.98]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Create your first {singularLabel}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default TableTemplate;
