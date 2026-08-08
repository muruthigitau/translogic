import { useData } from "@/contexts/DataContext";
import { useRef, useMemo } from "react";
import { useLocation } from "react-router-dom";
import FieldRenderer from "./FieldRenderer";

const FieldItem = ({ item }) => {
  const { form, setForm, selectedItem, setSelectedItem } = useData();
  const ref = useRef(null);
  const location = useLocation();

  if (!item) {
    console.error(`Item is undefined`);
    return null;
  }

  const isNewDoc = location.pathname.endsWith("/new");

  // If docstatus is 1 (submitted), fields are read-only unless allow_on_submit is 1
  const isSubmitted = form?.docstatus === 1;
  const isReadOnly = useMemo(() => {
    if (isNewDoc) return false;
    if (isSubmitted) {
      // Submitted documents: only editable if allow_on_submit is 1
      return !(item.allow_on_submit === 1 || item.allow_on_submit === true);
    }
    return item?.read_only === 1 || item?.read_only === true;
  }, [isNewDoc, isSubmitted, item?.read_only, item?.allow_on_submit]);

  const fieldValue =
    form &&
    form[item?.fieldname] !== undefined &&
    form[item?.fieldname] !== null
      ? form[item?.fieldname]
      : isNewDoc && item?.default !== undefined
        ? item.default
        : null;

  const handleSelect = (e) => {
    e.stopPropagation();
    setSelectedItem(item);
  };

  const handleChange = (field, value) => {
    setForm((prevData) => ({
      ...prevData,
      [field.fieldname]: value,
    }));
  };

  const isSelected = selectedItem?.fieldname === item.fieldname;

  return (
    <div
      ref={ref}
      className={`relative flex flex-col w-full break-words rounded-md font-bold text-[14px] px-2 text-gray-900 my-4 ${
        isSelected ? "border-yellow-600" : "border-gray-300"
      } ${
        item?.read_only
          ? "text-gray-500"
          : item.fieldtype === "Check" ||
              item.fieldtype === "Button" ||
              item.fieldtype === "MultiSelect" ||
              item.fieldtype === "Table"
            ? "border-none bg-transparent py-2"
            : "border min-h-10 bg-white"
      } ${item?.hidden || (item?.read_only && !fieldValue) ? "hidden" : ""}`}
      onClick={handleSelect}
      tabIndex={0}
    >
      <FieldRenderer
        fieldtype={item.fieldtype}
        item={{ ...item, read_only: isReadOnly || item.read_only }}
        value={fieldValue}
        placeholder={item?.label}
        handleInputChange={handleChange}
        label={item.label}
      />
    </div>
  );
};

export default FieldItem;
