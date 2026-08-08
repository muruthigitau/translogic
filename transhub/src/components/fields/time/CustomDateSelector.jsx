import { forwardRef, useEffect, useState } from "react";
import ReactDatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

const DatePicker = ReactDatePicker.default || ReactDatePicker;

const formatDateDisplay = (dateInput) => {
  if (!dateInput) return "";
  let dateStr;
  if (dateInput instanceof Date) {
    dateStr = dateInput.toISOString().split("T")[0];
  } else {
    dateStr = String(dateInput);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [year, month, day] = dateStr.split("-");
    return `${day}-${month}-${year}`;
  }
  return dateStr;
};

const toJSDate = (dateInput) => {
  if (!dateInput) return null;
  if (dateInput instanceof Date) {
    return isNaN(dateInput.getTime()) ? null : dateInput;
  }
  const str = String(dateInput);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
  const [year, month, day] = str.split("-");
  const date = new Date(year, month - 1, day);
  return isNaN(date.getTime()) ? null : date;
};

const toDateString = (date) => {
  if (!date || isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const parseDateInput = (inputStr) => {
  if (/^\d{2}-\d{2}-\d{4}$/.test(inputStr)) {
    const [day, month, year] = inputStr.split("-");
    const formattedDate = `${year}-${month}-${day}`;
    const date = new Date(formattedDate);
    return isNaN(date.getTime()) ? null : formattedDate;
  }
  return null;
};

const CustomInputButton = forwardRef(({ onClick }, ref) => (
  <button
    ref={ref}
    type="button"
    onClick={onClick}
    className="absolute bg-gradient-to-tl from-purple-700 to-pink-500 rounded-md text-white right-0 h-full p-[1px] focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed"
    aria-label="Open calendar"
  >
    <svg
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    </svg>
  </button>
));

const CustomDateSelector = ({ selectedDate, onChange, readOnly }) => {
  const [value, setValue] = useState(() => toJSDate(selectedDate));
  const [inputValue, setInputValue] = useState(() =>
    formatDateDisplay(selectedDate),
  );

  useEffect(() => {
    setValue(toJSDate(selectedDate));
    setInputValue(formatDateDisplay(selectedDate));
  }, [selectedDate]);

  const handleInputChange = (event) => {
    setInputValue(event.target.value);
  };

  const handleInputBlur = () => {
    const parsedDate = parseDateInput(inputValue);
    if (parsedDate) {
      setValue(toJSDate(parsedDate));
      setInputValue(formatDateDisplay(parsedDate));
      onChange(parsedDate);
    } else {
      setInputValue(formatDateDisplay(value));
      setValue(null);
      onChange(null);
    }
  };

  const handleCalendarChange = (date) => {
    const dateStr = toDateString(date);
    setValue(date);
    setInputValue(formatDateDisplay(dateStr));
    onChange(dateStr);
  };

  return (
    <div className="flex flex-row w-full focus:outline-none focus:ring-0 focus:border-none">
      <input
        type="text"
        value={inputValue}
        onChange={handleInputChange}
        readOnly={readOnly}
        onBlur={handleInputBlur}
        placeholder="DD-MM-YYYY"
        className="w-full focus:outline-none focus:ring-0 focus:border-none"
      />
      <div className={`w-6 ${readOnly ? "hidden" : ""}`}>
        <DatePicker
          selected={value}
          onChange={handleCalendarChange}
          disabled={readOnly}
          placeholderText=""
          customInput={<CustomInputButton />}
        />
      </div>
    </div>
  );
};

export default CustomDateSelector;
