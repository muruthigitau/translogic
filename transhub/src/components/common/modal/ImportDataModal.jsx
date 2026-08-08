import React, { useState } from "react";
import { FiUploadCloud } from "react-icons/fi";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { snakeCase } from "lodash";
import Modal from "./Modal";
import CustomButton from "../buttons/Custom";
import SecondaryButton from "../buttons/Secondary";
import { useData } from "@/contexts/DataContext";
import { useNavigate } from "react-router-dom";
import SampleTable from "./imports/Sample";
import ImportFieldMapping from "./imports/ImportFieldMapping";

const ImportDataModal = ({ isOpen, onRequestClose, onSendData }) => {
  const [file, setFile] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [data, setData] = useState([]);
  const [displayedData, setDisplayedData] = useState([]);
  const [selectedColumns, setSelectedColumns] = useState([]);
  const [importErrors, setImportErrors] = useState([]);
  const navigate = useNavigate();

  const { setLoading } = useData();

  const handleFileChange = (e) => {
    const uploadedFile = e.target.files[0];
    setFile(uploadedFile);
    readFile(uploadedFile);
  };

  const readFile = (uploadedFile) => {
    if (!uploadedFile) {
      console.error("No file uploaded.");
      return;
    }

    const fileType = uploadedFile.name.split(".").pop().toLowerCase();
    const reader = new FileReader();

    reader.onload = (event) => {
      const fileResult = event?.target?.result;

      if (!fileResult) {
        console.error("Failed to read file data.");
        return;
      }

      if (fileType === "csv") {
        const csvData = Papa.parse(fileResult, { header: false });
        processFileData(csvData.data, false);
      } else if (["xls", "xlsx"].includes(fileType)) {
        const workbook = XLSX.read(fileResult, { type: "binary" });
        const sheetName = workbook.SheetNames[0];
        const sheet = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
          header: 1,
        });
        processFileData(sheet, true);
      } else if (fileType === "txt") {
        const txtData = fileResult.split("\n").map((row) => row.split("\t"));
        processFileData(txtData, false);
      }
    };

    if (fileType === "csv" || fileType === "txt") {
      reader.readAsText(uploadedFile);
    } else if (["xls", "xlsx"].includes(fileType)) {
      reader.readAsBinaryString(uploadedFile);
    } else {
      console.error("Unsupported file type.");
    }
  };

  const processFileData = (rawData, useHeaders) => {
    if (rawData.length > 0) {
      const headerRow = rawData[0].map((header) => snakeCase(header));
      const rows = rawData.slice(1).map((row) => {
        return row.reduce((acc, value, index) => {
          acc[headerRow[index]] = value;
          return acc;
        }, {});
      });

      setHeaders(headerRow);
      setData(rows);

      setDisplayedData(rows.slice(0, 5));
    } else {
      console.error("File data is empty.");
    }
  };

  const handleColumnSelection = (fieldname, selectedHeader) => {
    setSelectedColumns((prevSelectedColumns) => ({
      ...prevSelectedColumns,
      [fieldname]: selectedHeader,
    }));
  };

  const handleColumnDelete = (fieldname) => {
    setSelectedColumns((prevSelectedColumns) => {
      const updatedSelectedColumns = { ...prevSelectedColumns };
      delete updatedSelectedColumns[fieldname];
      return updatedSelectedColumns;
    });
  };

  const handleSendData = async () => {
    setLoading(true);

    const filteredData = data.map((row) => {
      const filteredRow = {};

      Object.keys(selectedColumns).forEach((field) => {
        const targetField = field;
        const mappedColumn = selectedColumns[field];

        if (row[mappedColumn] !== undefined) {
          filteredRow[targetField] = row[mappedColumn];
        } else {
          filteredRow[targetField] = null;
        }
      });

      return filteredRow;
    });

    const res = await onSendData(filteredData);
    if (res) {
      if (res?.data?.errors) {
        setImportErrors(res.data.errors);
      } else if (res?.error) {
        setImportErrors(res.error);
        onRequestClose();
      } else {
        onRequestClose();
        navigate(0);
      }
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onRequestClose}
      position="top"
      className="!pt-10"
    >
      <div className="grid !w-[70vw] !min-h-[50vh]">
        <h2 className="text-xl font-semibold mb-6">Import Data</h2>
        {importErrors.length > 0 && (
          <div
            className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4"
            role="alert"
          >
            <strong className="font-bold">Errors occurred:</strong>
            <ul className="list-inside text-left">
              {importErrors.map((error, index) => (
                <li key={index} className="break-words text-gray-800">
                  <strong className="text-red-600">
                    {index + 1}. {error.error}
                  </strong>
                  :{" "}
                  {JSON.stringify(error.data).split(" ").slice(0, 5).join(" ")}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="border-4 grid grid-cols-1 items-center justify-center border-dashed p-6 mb-4 rounded-lg transition-all duration-200">
          <FiUploadCloud className="mx-auto text-5xl text-gray-400 mb-4" />
          <label className="w-full flex items-center justify-center">
            <input type="file" onChange={handleFileChange} className="hidden" />
            <span className="block w-1/2 text-center bg-purple-500 text-white py-2 px-4 rounded cursor-pointer hover:bg-purple-600 transition-all duration-200">
              {file ? file.name : "Select File"}
            </span>
          </label>
        </div>
        {headers.length > 0 && (
          <ImportFieldMapping
            headers={headers}
            displayedData={displayedData}
            selectedColumns={selectedColumns}
            handleColumnSelection={handleColumnSelection}
            setSelectedColumns={setSelectedColumns}
          />
        )}

        <div className="flex justify-end items-center space-x-4 mt-4 text-gray-100">
          <CustomButton
            onClick={onRequestClose}
            text={"Cancel"}
            className={"!text-base !px-6"}
          />
          <SecondaryButton
            onClick={handleSendData}
            text={"Import Data"}
            className={"!text-base !py-1 !px-6"}
          />
        </div>
      </div>
    </Modal>
  );
};

export default ImportDataModal;
