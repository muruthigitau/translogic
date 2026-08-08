import { useData } from "@/contexts/DataContext";
import { saveToDB } from "@/utils/indexedDB";
import { toUnderscoreLowercase } from "@/utils/textConvert";
import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import { useFrappeGetCall } from "frappe-react-sdk";
import PrimaryButton from "../common/buttons/Primary";
import TableField from "./TableField";

const ConnectionField = ({ value = [], field, hidden, readOnly }) => {
  const [options, setOptions] = useState([]);
  const { setForm } = useData();
  const navigate = useNavigate();
  const { id } = useParams();

  const slug_link = useMemo(() => {
    return field?.options ? toUnderscoreLowercase(field.options) : null;
  }, [field?.options]);

  const appData = useMemo(() => {
    return {
      search_fields: field?.search_fields || "name",
      title_field: field?.title_field || "name",
      link_field: field?.linked_field || "name",
    };
  }, [field]);

  const frappeFilters = useMemo(() => {
    if (!field?.options || !id) return null;
    const link_field = field?.linked_field || "name";
    return [[field.options, link_field, "=", id]];
  }, [field, id]);

  const { data: listData, error } = useFrappeGetCall(
    "frappe.client.get_list",
    {
      doctype: field?.options,
      fields: ["*"],
      filters: frappeFilters,
      page_length: 10,
    },
    field?.options && id && !hidden ? `connection-${field.options}-${id}` : null
  );

  useEffect(() => {
    if (listData?.message) {
      setOptions(listData.message);
    } else if (error) {
      console.error("Error fetching connection field options:", error);
      setOptions([]);
    }
  }, [listData, error]);

  if (hidden || !id) return null;

  const handleAddNew = () => {
    setForm({ [appData?.link_field]: id });
    navigate(`/app/${slug_link}/new`);
  };

  const handleViewAll = () => {
    const activeFilters = {
      [appData?.link_field]: { value: id, matchType: "equals" },
    };
    saveToDB(`/app/${slug_link}`, activeFilters).catch((err) =>
      console.error(`Failed to save filters: ${err.message}`)
    );
    navigate(`/app/${slug_link}`);
  };

  return (
    <div className="flex flex-col space-y-4 py-2 w-full">
      <TableField field={field} value={options} readOnly={true} />
      {!readOnly && (
        <div className="flex flex-row space-x-4 pb-2 w-full">
          <PrimaryButton onClick={handleViewAll} text={"View All"} />
          <PrimaryButton onClick={handleAddNew} text={"Add New"} />
        </div>
      )}
    </div>
  );
};

export default ConnectionField;