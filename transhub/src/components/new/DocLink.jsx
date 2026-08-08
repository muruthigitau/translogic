import { useData } from "@/contexts/DataContext";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useFrappeGetDocList } from "frappe-react-sdk";
import { useEffect, useState } from "react";
import Select from "react-select";

const DocLink = ({
  name,
  handleChange,
  placeholder,
  initialData,
  doc,
  exclude = [],
  isMulti = false,
  onLinkResponse,
  field,
  isNew,
}) => {
  const { data, form } = useData();
  const [selected, setSelected] = useState(initialData);
  const [localData, setLocalData] = useState({});
  const [holder, setHolder] = useState(placeholder);
  const [options, setOptions] = useState([]);
  const [allOptions, setAllOptions] = useState([]);

  const targetDocType = doc.split(".").pop();

  useEffect(() => {
    if (form) {
      setLocalData(form);
    } else {
      setLocalData(data);
    }
  }, [form, data]);

  let queryFilters = {};
  if (field?.filter_on) {
    const conditions = field.filter_on.split(",");
    conditions.forEach((condition) => {
      const [rawKey, rawValue] = condition
        .split("==")
        .map((part) => part.trim());
      let value;
      if (rawValue.startsWith("{") && rawValue.endsWith("}")) {
        const dataKey = rawValue.slice(1, -1).trim();
        value =
          localData[dataKey]?.name ||
          localData[dataKey]?.value ||
          localData[dataKey];
      } else {
        value = rawValue.replace(/['"]/g, "").trim();
      }
      queryFilters[rawKey] = value;
    });
  }

  const { data: listData, error } = useFrappeGetDocList(
    targetDocType,
    {
      fields: ["name", "title", "first_name", "last_name", "username"],
      filters: queryFilters,
      limit_page_length: 200,
    },
    targetDocType
      ? `link-options-${targetDocType}-${JSON.stringify(queryFilters)}`
      : null,
  );

  useEffect(() => {
    if (localData[field?.fieldname] && !isMulti) {
      const value =
        typeof localData[field?.fieldname] === "object" &&
        localData[field?.fieldname] !== null
          ? localData[field?.fieldname].value ||
            localData[field?.fieldname].name
          : localData[field?.fieldname];
      setHolder(value);
    } else if (placeholder) {
      const placeholderValue =
        typeof placeholder === "object" && placeholder !== null
          ? placeholder.value || placeholder.name
          : placeholder;
      setHolder(placeholderValue);
    }

    if (initialData) {
      const initialOptions = Array.isArray(initialData)
        ? initialData.map((item) => ({
            value: item,
            label: typeof item === "object" ? item.name || item.title : item,
          }))
        : [
            {
              value: initialData,
              label:
                typeof initialData === "object"
                  ? initialData.name || initialData.title
                  : initialData,
            },
          ];
      setSelected(initialOptions);
    }
  }, [localData, placeholder, initialData, field]);

  useEffect(() => {
    if (error) {
      // toast.error(`Failed to fetch data: ${error.message || error}`);
      return;
    }

    if (listData) {
      const labelList = field?.label?.split(",");
      const fetchedOptions = listData.map((option) => {
        let label = labelList
          ?.map((labelKey) => option[labelKey.trim()])
          .filter(Boolean)
          .join(" ");
        if (!label) {
          if (option.title) label = option.title;
          else if (option.first_name || option.last_name)
            label =
              `${option.first_name || ""} ${option.last_name || ""}`.trim();
          else if (option.username) label = option.username;
          else label = option.name;
        }

        return {
          value: option,
          label: label,
        };
      });

      const filteredOptions = exclude.length
        ? fetchedOptions?.filter(
            (option) =>
              !exclude.some(
                (excluded) =>
                  (excluded.name || excluded.id) === option.value.name,
              ),
          )
        : fetchedOptions;

      setOptions(filteredOptions);
      setAllOptions(fetchedOptions);

      if (onLinkResponse) {
        onLinkResponse({ data: listData });
      }
    }
  }, [listData, error, exclude]);

  const handleSelectionChange = (selectedOption) => {
    const validSelections = Array.isArray(selectedOption)
      ? selectedOption.filter((selected) =>
          allOptions.some(
            (option) => option.value.name === selected.value.name,
          ),
        )
      : allOptions.some(
            (option) => option.value.name === selectedOption?.value?.name,
          )
        ? selectedOption
        : null;

    setSelected(validSelections);
    handleChange(validSelections);
  };

  const handleAddNew = () => {
    window.open(
      `/app/${targetDocType.toLowerCase().replace(/\s+/g, "-")}/new`,
      "_blank",
    );
  };

  return (
    <div className="flex w-full items-center space-x-3">
      <div className="w-full items-center">
        {!field?.readonly && (
          <Select
            value={selected}
            onChange={handleSelectionChange}
            options={options}
            isSearchable
            placeholder={holder?.value || holder}
            isMulti={isMulti}
            className="text-xs text-gray-800 dark:text-gray-200"
          />
        )}
      </div>

      <button
        type="button"
        onClick={handleAddNew}
        className="py-1.5 px-3 rounded bg-purple-500 hover:bg-purple-700 text-white"
        title="Add New"
      >
        <FontAwesomeIcon icon={faPlus} />
      </button>
    </div>
  );
};

export default DocLink;
