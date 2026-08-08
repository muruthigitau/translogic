import { useConfig } from "@/contexts/ConfigContext";
import { useData } from "@/contexts/DataContext";
import { useFrappeGetCall } from "frappe-react-sdk";
import { useEffect, useState } from "react";
import Select from "react-select";
import QuickEntryModal from "../list/quickentry";

const LinkSelectField = ({
  value = [],
  onChange,
  onValueChange,
  placeholder = "",
  readOnly = false,
  preview = false,
  hidden = false,
  field,
  docMeta,
}) => {
  const [filterValue, setFilterValue] = useState("");
  const [options, setOptions] = useState([]);
  const [display, setDisplay] = useState([]);
  const [isQuickEntryModalOpen, setIsQuickEntryModalOpen] = useState(false);

  const config = useConfig();
  const { form } = useData();

  const targetDocType = field?.options;

  const titleField = docMeta?.title_field || "name";

  let parsedFilters = {};
  if (field?.filter_format) {
    parsedFilters = field.filter_format.split("&&").reduce((acc, condition) => {
      let [key, val] = condition.split("==").map((s) => s.trim());
      val = val.replace(/^"|"$/g, "");
      val = val.replace(/\{(.+?)\}/g, (_, match) => {
        const formValue = form[match];
        return formValue !== undefined
          ? typeof formValue === "object" && formValue?.name
            ? formValue?.name
            : formValue
          : `{${match}}`;
      });
      acc[key] = val;
      return acc;
    }, {});
  }

  const { data: searchResults } = useFrappeGetCall(
    "frappe.client.get_list",
    {
      doctype: targetDocType,
      txt: filterValue || "",
      filters: parsedFilters,
      fields: ["name", titleField].concat(
        docMeta?.search_fields
          ? docMeta.search_fields.split(",").map((f) => f.trim())
          : [],
      ),
      limit_page_length: 10,
    },
    targetDocType && !readOnly && !preview && !hidden
      ? `link-search-${targetDocType}-${filterValue}-${JSON.stringify(parsedFilters)}`
      : null,
  );

  useEffect(() => {
    if (!searchResults?.message) {
      setOptions([{ value: "add-new", label: "+ Add new", isAddNew: true }]);
      return;
    }

    const formatted = searchResults.message.map((doc) => {
      const label = doc[titleField] || doc.name;
      const searchFields = docMeta?.search_fields
        ? docMeta.search_fields.split(",").map((f) => f.trim())
        : [];

      const subLabel = searchFields
        .map((f) => doc[f])
        .filter(Boolean)
        .join(", ");

      return {
        value: doc.name,
        label: subLabel ? `${label} (${subLabel})` : label,
        fullData: doc,
      };
    });

    setOptions([
      ...formatted,
      { value: "add-new", label: "+ Add new", isAddNew: true },
    ]);
  }, [searchResults, docMeta, titleField]);

  useEffect(() => {
    if (Array.isArray(value)) {
      const formattedValue = value
        .map((val) => {
          if (!val) return null;
          if (typeof val === "object") {
            const docName = val.name || val.value;
            if (!docName) return null;
            const docLabel = val[titleField] || val.label || docName;
            return {
              value: docName,
              label: docLabel,
              fullData: val.fullData || val,
            };
          }
          return {
            value: val,
            label: val,
            fullData: { name: val },
          };
        })
        .filter(Boolean);
      setDisplay(formattedValue);
    } else if (typeof value === "string" && value) {
      setDisplay([{ value: value, label: value, fullData: { name: value } }]);
    } else {
      setDisplay([]);
    }
  }, [value, titleField]);

  const handleSelectionChange = (selectedOptions) => {
    const selectedArray = selectedOptions || [];

    if (selectedArray.some((option) => option.isAddNew)) {
      setIsQuickEntryModalOpen(true);
    } else {
      if (onChange) {
        onChange(selectedArray.map((option) => option.fullData));
      }
      if (onValueChange) {
        onValueChange(selectedArray);
      }
      if (config?.setSelectedItem) {
        config.setSelectedItem(null);
      }
    }
  };

  const handleClose = (response) => {
    setIsQuickEntryModalOpen(false);
    if (response?.name && Array.isArray(value)) {
      const nextRawItem = {
        name: response.name,
        [titleField]: response[titleField] || response.name,
        ...response,
      };

      const updatedFullData = [
        ...value.map((v) => v.fullData || v),
        nextRawItem,
      ];
      if (onChange) {
        onChange(updatedFullData);
      }

      if (onValueChange) {
        const nextSelectOption = {
          value: response.name,
          label: response[titleField] || response.name,
          fullData: nextRawItem,
        };
        onValueChange([...display, nextSelectOption]);
      }
    }
  };

  if (hidden || preview) return null;

  return (
    <div className="relative w-full">
      {isQuickEntryModalOpen && (
        <QuickEntryModal
          isOpen={isQuickEntryModalOpen}
          onClose={handleClose}
          doc={targetDocType}
          configData={docMeta}
          redirect={false}
        />
      )}
      <Select
        isMulti
        options={options}
        value={display}
        onChange={handleSelectionChange}
        placeholder={placeholder || `Select ${field?.label || ""}`}
        classNamePrefix="custom-select"
        onInputChange={(input) => setFilterValue(input)}
        isDisabled={readOnly}
        getOptionValue={(option) => option.value}
        getOptionLabel={(option) => option.label}
      />
    </div>
  );
};

export default LinkSelectField;
