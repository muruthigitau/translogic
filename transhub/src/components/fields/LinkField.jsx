import { motion } from "framer-motion";
import { useFrappeGetCall } from "frappe-react-sdk";
import { ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import DocLink from "@/components/common/DocLink";
import { getDocRoute } from "@/utils/docRoutes";
import QuickEntryModal from "../list/quickentry";

const LinkField = ({
  value = "",
  onChange,
  placeholder = "",
  readOnly = false,
  preview = false,
  hidden = false,
  field,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [options, setOptions] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isQuickEntryModalOpen, setIsQuickEntryModalOpen] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const targetDocType = field?.options;

  // 1. Fetch metadata for the linked DocType
  const { data: metaData } = useFrappeGetCall(
    "frappe.desk.form.load.getdoctype",
    { doctype: targetDocType },
    targetDocType ? `meta-${targetDocType}` : null,
  );

  const meta = metaData?.docs?.[0];
  const titleField = meta?.title_field || "name";

  // 2. Fetch the display text for the initial string value
  const { data: initialDocData } = useFrappeGetCall(
    "frappe.client.get_value",
    {
      doctype: targetDocType,
      filters: { name: value },
      fieldname: titleField,
    },
    targetDocType && value && typeof value === "string"
      ? `link-val-${targetDocType}-${value}`
      : null,
  );

  // Sync value text representation
  useEffect(() => {
    if (!value) {
      setSearchTerm("");
      return;
    }
    if (typeof value === "object") {
      setSearchTerm(value[titleField] || value.name || "");
    } else if (initialDocData?.message?.[titleField]) {
      setSearchTerm(initialDocData.message[titleField]);
    } else {
      setSearchTerm(value);
    }
  }, [value, initialDocData, titleField]);

  // 3. Query option list based on input characters (with explicit txt binding)
  const { data: searchResults } = useFrappeGetCall(
    "frappe.client.get_list",
    {
      doctype: targetDocType,
      txt: searchTerm || "",
      fields: ["name", titleField].concat(
        meta?.search_fields
          ? meta.search_fields.split(",").map((f) => f.trim())
          : [],
      ),
      limit_page_length: 10,
    },
    targetDocType && isDropdownOpen
      ? `link-search-${targetDocType}-${searchTerm}`
      : null,
  );

  // Format lookup variations array
  useEffect(() => {
    if (!searchResults?.message) return;

    const formatted = searchResults.message.map((doc) => {
      const label = doc[titleField] || doc.name;

      const searchFields = meta?.search_fields
        ? meta.search_fields.split(",").map((f) => f.trim())
        : [];

      const subFields = searchFields
        .map((f) => doc[f])
        .filter(Boolean)
        .join(", ");

      return {
        value: doc.name,
        label: label,
        subFields: subFields,
      };
    });

    setOptions([
      ...formatted,
      {
        value: "add-new",
        label: "+ Add new",
        subFields: "",
        isAddNew: true,
      },
    ]);
  }, [searchResults, meta, titleField]);

  const handleInputChange = (e) => {
    setSearchTerm(e.target.value);
    setIsDropdownOpen(true);
  };

  const handleSelectionChange = (option) => {
    if (option?.isAddNew) {
      setIsQuickEntryModalOpen(true);
    } else {
      setSearchTerm(option.label);
      onChange(option.value);
      setIsDropdownOpen(false);
    }
  };

  const handleClose = (response) => {
    setIsQuickEntryModalOpen(false);
    if (response?.name) {
      const newLabel = response[titleField] || response.name;
      setSearchTerm(newLabel);
      onChange(response.name);
    }
  };

  const clearSelection = () => {
    setSearchTerm("");
    onChange(null);
  };

  const openLink = () => {
    const docName = typeof value === "object" ? value?.name : value;
    // Prefer the hub page (the desk path would leave the SPA).
    const route = getDocRoute(targetDocType, docName);
    if (route) navigate(route);
  };

  if (hidden || preview) return null;

  // Read-only documents (submitted/draft detail forms): the value stays a real
  // link so the related page can be opened from the field itself.
  if (readOnly) {
    const linkedName = typeof value === "object" ? value?.name : value;
    if (!linkedName) {
      return (
        <div className="w-full px-1 py-1 text-sm text-slate-400">{placeholder}</div>
      );
    }
    return (
      <div className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5">
        <DocLink
          doctype={targetDocType}
          name={linkedName}
          className="text-sm font-semibold"
        >
          {searchTerm || linkedName}
        </DocLink>
        <ExternalLink size={12} className="shrink-0 text-slate-400" />
      </div>
    );
  }

  return (
    <div className="relative w-full">
      {isQuickEntryModalOpen && (
        <QuickEntryModal
          isOpen={isQuickEntryModalOpen}
          onClose={handleClose}
          doc={targetDocType}
          configData={meta}
          redirect={false}
        />
      )}
      <div className="relative w-full flex flex-row items-center justify-between">
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          placeholder={placeholder}
          className="px-1 w-full focus:outline-none focus:ring-0 focus:border-none bg-transparent"
          disabled={readOnly || preview}
          onFocus={() => setIsDropdownOpen(true)}
          onBlur={(e) => {
            if (!e.relatedTarget?.closest(".dropdown-item")) {
              setIsDropdownOpen(false);
            }
          }}
        />
        {value && (
          <div className="flex flex-row items-center">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                clearSelection();
              }}
              className="text-gray-800 font-bold hover:text-gray-700 text-xs ml-1 mr-2"
              title="Clear selection"
            >
              ✕
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                openLink();
              }}
              className="text-purple-800 hover:text-gray-700 hover:bg-pink-50 font-bold mr-1"
              title="Open link"
            >
              →
            </button>
          </div>
        )}
      </div>
      {isDropdownOpen && options.length > 0 && createPortal(
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="fixed bg-white text-left border border-gray-300 rounded-sm shadow-lg z-[9999] max-h-80 overflow-y-auto"
          data-portal="link-field"
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            top: inputRef.current
              ? inputRef.current.getBoundingClientRect().bottom + 4 + "px"
              : "100%",
            left: inputRef.current
              ? inputRef.current.getBoundingClientRect().left + "px"
              : "0",
            width: inputRef.current
              ? inputRef.current.getBoundingClientRect().width + "px"
              : "200px",
          }}
        >
          {options.map((option) => (
            <div
              key={option.value}
              className={`dropdown-item cursor-pointer py-1 px-2 text-sm hover:bg-gray-100 ${
                searchTerm === option.label ? "bg-gray-200" : ""
              }`}
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleSelectionChange(option);
              }}
            >
              <div className="space-y-1">
                <div
                  className={`font-semibold text-sm ${
                    option.isAddNew ? "text-blue-600" : "text-black"
                  }`}
                >
                  {option.label}
                </div>
                {option.subFields && !option.isAddNew && (
                  <div className="text-xs text-gray-500">{option.subFields}</div>
                )}
              </div>
            </div>
          ))}
        </motion.div>,
        document.body
      )}
    </div>
  );
};

export default LinkField;
