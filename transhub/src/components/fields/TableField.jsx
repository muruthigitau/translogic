import { useConfig } from "@/contexts/ConfigContext";
import { useData } from "@/contexts/DataContext";
import { useEffect, useState } from "react";
import Table from "./table";
import TableActions from "./table/TableActions";
import TableModal from "./table/TableModal";
import { useTableLogic } from "./table/useTableLogic";

const TableField = ({
  value = [],
  field,
  readOnly,
  preview,
  hidden,
  handleInputChange,
  ordered = false,
}) => {
  const currentDoctype = field?.options;
  const { doctypeMeta, configData } = useConfig();
  const docMeta = doctypeMeta?.docs?.find((doc) => doc.name === currentDoctype);

  const [initialTableData, setInitialTableData] = useState(value || []);
  const { setForm, data } = useData();

  useEffect(() => {
    if (data?.docs?.length > 0) {
      setInitialTableData(data.docs[0][field?.fieldname] || []);
    }
  }, [data, currentDoctype, field]);

  const {
    tableData,
    columnsData,
    selectedRows,
    editRowIndex,
    isModalOpen,
    selectAll,
    setIsModalOpen,
    handleAddRow,
    handleDeleteRows,
    handleRowEdit,
    handleSelectAll,
    handleCopyRows,
    handleCellChange,
    handleDeleteRow,
    handleDuplicateRow,
    getFieldDetails,
    handleRowSelect,
    handleSelectChange,
  } = useTableLogic({
    value: initialTableData,
    field,
    handleInputChange,
    configData: docMeta,
  });

  const [optionValue, setOptionValue] = useState(null);

  useEffect(() => {
    if (tableData) {
      setOptionValue(
        tableData.map((option) => ({
          value: option?.id,
          label: option?.id,
          fullData: option,
        })),
      );
    }
  }, [tableData]);

  useEffect(() => {
    setForm((prevState) => ({
      ...prevState,
      [field?.fieldname]: tableData.filter(
        (row) => !Object.values(row).every((v) => !v),
      ),
    }));
  }, [tableData, field?.fieldname, setForm]);

  if (hidden) return null;

  return (
    <div className="flex flex-col space-y-2 w-full">
      <Table
        columnsData={columnsData}
        tableData={readOnly ? value : tableData}
        selectedRows={selectedRows}
        handleCellChange={handleCellChange}
        handleDeleteRow={handleDeleteRow}
        handleDuplicateRow={handleDuplicateRow}
        handleRowEdit={handleRowEdit}
        handleSelectAll={handleSelectAll}
        selectAll={selectAll}
        readOnly={readOnly}
        preview={preview}
        configData={docMeta?.fields}
        getFieldDetails={getFieldDetails}
        handleRowSelect={handleRowSelect}
        ordered={ordered}
        doctypeName={currentDoctype}
        field={field}
      />

      {!readOnly && !preview && (
        <TableActions
          handleAddRow={handleAddRow}
          handleDeleteRows={handleDeleteRows}
          handleCopyRows={handleCopyRows}
          selectedRows={selectedRows}
        />
      )}

      {isModalOpen && editRowIndex !== null && (
        <TableModal
          rowIndex={editRowIndex}
          configData={docMeta}
          rowData={tableData[editRowIndex]}
          columnsData={columnsData}
          onClose={() => setIsModalOpen(false)}
          onSave={() => setIsModalOpen(false)}
          onChange={(field, value) => {
            handleCellChange(editRowIndex, field, value);
          }}
        />
      )}
    </div>
  );
};

export default TableField;
