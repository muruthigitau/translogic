import { useState } from "react";
import Select from "react-select";

const parseOptions = (optionsString) => {
  const parsed = optionsString
    .trim()
    .split("\n")
    .map((option) => ({
      label: option,
      value: option,
    }));
  return [{ label: " ", value: "" }, ...parsed];
};

const FilterSelect = ({
  name,
  handleChange,
  options,
  placeholder = "Select",
}) => {
  const parsedOptions =
    typeof options === "string"
      ? parseOptions(options)
      : [{ label: " ", value: "" }, ...(options || [])];

  const [selected, setSelected] = useState(parsedOptions[0]);

  const handleSelectionChange = (selectedOption) => {
    setSelected(selectedOption);
    handleChange(selectedOption?.value);
  };

  return (
    <Select
      value={selected}
      onChange={handleSelectionChange}
      options={parsedOptions}
      isSearchable
      placeholder={placeholder}
      classNamePrefix="custom-select"
    />
  );
};

export default FilterSelect;
