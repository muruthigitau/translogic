import React, { useEffect, useState } from "react";
import ChildTableEditableRows from "@/components/new/ChildTableEditableRows";
import ChildTableStandard from "@/components/new/ChildTableStandard";
import { useNavbar } from "@/contexts/NavbarContext";
import { useFrappePostCall, useFrappeGetCall } from "frappe-react-sdk";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useParams, useNavigate, useLocation } from "react-router-dom";

const ChildTable = ({
  name,
  handleChange,
  doc,
  field,
  placeholder = "Select",
  readOnly = false,
  hidden = false,
  type,
  initialData,
}) => {
  const [selected, setSelected] = useState(initialData?.value || []);
  const [linkResponse, setLinkResponse] = useState(null);
  const [linkDetail, setLinkDetail] = useState(placeholder);

  const { dashboardText } = useNavbar();
  const { id, slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const { call: createRow } = useFrappePostCall("frappe.client.insert");
  const { call: updateRow } = useFrappePostCall("frappe.client.save");

  const { data: tableData } = useFrappeGetCall(
    "frappe.client.get",
    {
      doctype: slug,
      name: id,
    },
    slug && id && type !== "new"
      ? `childtable-${slug}-${id}-${field.fieldname}`
      : null,
  );

  useEffect(() => {
    if (field.use_list && initialData) {
      setSelected(initialData[field.id] || []);
    }

    if (tableData?.message && type !== "new") {
      const currentTableRows = tableData.message[field.fieldname] || [];
      setSelected([...currentTableRows]);
    }
  }, [tableData, field.fieldname, initialData, field.use_list, type]);

  if (field.readonly) {
    const handleAddNew = () => {
      const currentPath = location.pathname;
      const pathSegments = currentPath.split("/").filter(Boolean);

      const lastSegment = pathSegments.pop();
      const secondLastSegment = pathSegments.pop();

      const newDocRoute = `/app/${field.options}/new`;

      const queryString = new URLSearchParams({
        [secondLastSegment]: lastSegment,
      }).toString();

      navigate(`${newDocRoute}?${queryString}`);
    };

    return (
      <div className="w-full items-center">
        Add New
        <button
          type="button"
          onClick={handleAddNew}
          className="ml-4 py-1.5 px-3 rounded bg-purple-500 hover:bg-purple-700 text-white"
          title="Add New"
        >
          <FontAwesomeIcon icon={faPlus} />
        </button>
      </div>
    );
  }

  const getColumnHeaders = () => {
    const fieldList = field?.fieldlist?.split("\n") || [];
    const fieldsToInclude = ["name", ...fieldList];

    const allKeys = new Set(fieldsToInclude);

    return Array.from(allKeys).map((key) => ({
      label: key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
      key,
    }));
  };

  const columns = getColumnHeaders();

  const handleSelectionChange = (selectedOption) => {
    let newSelection;

    if (Array.isArray(selectedOption)) {
      newSelection = selectedOption.map((option) => option.value);
    } else {
      newSelection = selectedOption?.value ? [selectedOption.value] : [];
    }

    setSelected((prevSelected) => {
      const updatedSelection = [...newSelection];
      const nameList = updatedSelection.map((item) => item.name);

      handleChange(nameList);
      return updatedSelection;
    });
  };

  const handleDelete = (item) => {
    const updatedSelection = selected.filter((i) => i !== item);
    setSelected(updatedSelection);
    const nameList = updatedSelection?.map((item) => item.name);
    handleChange(nameList);
  };

  const handleAddingRow = async (newRow) => {
    const response = await createRow({
      doc: {
        doctype: field.options,
        ...newRow,
      },
    });
    if (response?.message) {
      const updatedRows = [...selected, response.message];
      const nameList = updatedRows.map((item) => item.name);
      setSelected(updatedRows);
      handleChange(nameList);
    }
  };

  const handleSavingRow = async (rowId, row) => {
    await updateRow({
      doc: {
        doctype: field.options,
        name: rowId,
        ...row,
      },
    });
  };

  return (
    <div className={`relative ${hidden ? "hidden" : ""}`}>
      {field.childtable ? (
        <ChildTableEditableRows
          name={name}
          handleSelectionChange={handleSelectionChange}
          doc={doc}
          isMulti={true}
          placeholder={placeholder}
          selected={selected}
          setSelected={setSelected}
          setLinkResponse={setLinkResponse}
          field={field}
          linkResponse={linkResponse}
          type={type}
          readOnly={readOnly}
          columns={columns}
          handleDelete={handleDelete}
          handleAddingRow={handleAddingRow}
          handleSavingRow={handleSavingRow}
        />
      ) : (
        <ChildTableStandard
          name={name}
          handleSelectionChange={handleSelectionChange}
          doc={doc}
          isMulti={true}
          placeholder={placeholder}
          selected={selected}
          setLinkResponse={setLinkResponse}
          field={field}
          linkResponse={linkResponse}
          type={type}
          readOnly={readOnly}
          columns={columns}
          handleDelete={handleDelete}
        />
      )}
    </div>
  );
};

export default ChildTable;
