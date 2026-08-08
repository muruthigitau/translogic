import { fetchData } from "@/utils/Api";
import { useEffect, useState } from "react";
import Select from "react-select";
// import toast from "react-hot-toast"; // Ensure this import aligns with your toast setup

const LinkSelect = ({
  name,
  handleChange,
  endpoint,
  placeholder = "Select",
  isMulti = false,
  field,
}) => {
  const [selected, setSelected] = useState(null);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchOptions = async () => {
      if (field?.fiter_on) {
      }
      setLoading(true);
      try {
        const response = await fetchData({ page_length: 200 }, endpoint);

        if (response?.data?.data) {
          setOptions(
            response?.data?.data?.map((option) => ({
              value: option.id, // Adjust based on your API response
              label: option.name || option.id, // Adjust based on your API response
            })),
          );
        }
      } catch (error) {
        setError(error.message || error);
        // toast.error(`Failed to fetch data: ${error.message || error}`);
      } finally {
        setLoading(false);
      }
    };

    fetchOptions();
  }, [endpoint]);

  const handleSelectionChange = (selectedOption) => {
    setSelected(selectedOption);
    handleChange(name, selectedOption ? selectedOption.value : null);
  };

  if (loading) {
    // return <div>Loading...</div>;
  }

  if (error) {
    // return <div>Error: {error}</div>;
  }

  return (
    <Select
      value={selected}
      onChange={handleSelectionChange}
      options={options}
      isSearchable
      placeholder={placeholder}
      isMulti={isMulti}
      className="text-xs text-gray-800 dark:text-gray-200"
    />
  );
};

export default LinkSelect;
