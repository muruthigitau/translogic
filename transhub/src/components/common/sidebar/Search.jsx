import {
  faArrowLeft,
  faArrowRight,
  faCalculator,
  faChevronDown,
  faChevronUp,
  faFolder,
  faSearch,
  faSlidersH,
  faTags,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useFrappeGetCall } from "frappe-react-sdk";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useModal } from "@/contexts/ModalContext";

const Search = ({ isCollapsed }) => {
  const { showMessage } = useModal();
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDocType, setSelectedDocType] = useState("All");
  const [allowedDocTypes, setAllowedDocTypes] = useState([]);
  const [filteredOptions, setFilteredOptions] = useState({});
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  const [limit, setLimit] = useState(20);
  const [start, setStart] = useState(0);
  const [collapsedGroups, setCollapsedGroups] = useState({});

  const navigate = useNavigate();
  const inputRef = useRef(null);
  const listContainerRef = useRef(null);

  const queryTerm = searchTerm.trim().replace(/\s\s+/g, " ");

  const { data: settingsData } = useFrappeGetCall(
    "frappe.client.get",
    { doctype: "Global Search Settings", name: "Global Search Settings" },
    isModalOpen ? "global-search-settings" : null,
  );

  const searchParams = {
    text: queryTerm,
    limit: limit,
    start: start,
  };
  if (selectedDocType !== "All") {
    searchParams.doctype = selectedDocType;
  }

  const { data: searchResponse, isValidating } = useFrappeGetCall(
    "frappe.utils.global_search.search",
    searchParams,
    queryTerm.length > 1
      ? `awesomebar-${selectedDocType}-${queryTerm}-${start}-${limit}`
      : null,
  );

  useEffect(() => {
    if (settingsData?.message?.allowed_in_global_search) {
      const types = settingsData.message.allowed_in_global_search.map(
        (item) => item.document_type,
      );
      setAllowedDocTypes(types);
    }
  }, [settingsData]);

  useEffect(() => {
    setStart(0);
  }, [searchTerm, selectedDocType, limit]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsModalOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (isModalOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isModalOpen]);

  useEffect(() => {
    if (!queryTerm || queryTerm.length <= 1) {
      setFilteredOptions({});
      return;
    }

    const localOptions = [];
    const lowerTerm = queryTerm.toLowerCase();

    if (
      lowerTerm.includes("random") &&
      (selectedDocType === "All" || selectedDocType === "Actions")
    ) {
      const chars =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
      let randomPass = "";
      for (let i = 0; i < 16; i++) {
        randomPass += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      localOptions.push({
        doctype: "Actions",
        name: "Generate Random Password",
        title: "Generate Random Password",
        content: randomPass,
        icon: faCalculator,
        isAction: true,
        action: () =>
          showMessage({
            title: "Generated password",
            message: randomPass,
            tone: "info",
            confirmText: "Copy & close",
          }),
      });
    }

    const calcTerm = lowerTerm.startsWith("=")
      ? queryTerm.substring(1)
      : queryTerm;
    const firstChar = calcTerm.trim().charAt(0);
    if (
      (firstChar === "(" || !isNaN(parseInt(firstChar))) &&
      (selectedDocType === "All" || selectedDocType === "Calculator")
    ) {
      try {
        const result = new Function(`return (${calcTerm})`)();
        if (typeof result === "number" && !isNaN(result)) {
          const matchedNumbers = calcTerm.match(/[+-]?([0-9]*[.])?[0-9]+/g);
          let maxDecimals = 2;
          if (matchedNumbers) {
            const decimalCounts = matchedNumbers.map((num) => {
              if (Math.floor(num) === parseFloat(num)) return 0;
              return num.toString().split(".")[1]?.length || 0;
            });
            maxDecimals = Math.max(...decimalCounts, 2);
          }
          const roundedResult = parseFloat(result.toFixed(maxDecimals));
          localOptions.push({
            doctype: "Calculator",
            name: `${calcTerm} = ${roundedResult}`,
            title: `${calcTerm} = ${roundedResult}`,
            content: "Calculator Result",
            icon: faCalculator,
            isAction: true,
            action: () =>
          showMessage({
            title: "Calculator result",
            message: `${calcTerm} = ${roundedResult}`,
            tone: "info",
          }),
          });
        }
      } catch (e) {}
    }

    const remoteOptions = searchResponse?.message || [];
    const allOptions = [...localOptions, ...remoteOptions];

    const grouped = allOptions.reduce((acc, item) => {
      const type = item.doctype || "Other";
      if (selectedDocType !== "All" && type !== selectedDocType) {
        return acc;
      }
      if (!acc[type]) {
        acc[type] = [];
      }
      acc[type].push(item);
      return acc;
    }, {});

    const sortedGroups = Object.keys(grouped).sort((a, b) => {
      if (a === selectedDocType) return -1;
      if (b === selectedDocType) return 1;
      return 0;
    });

    const sortedGroupedMap = {};
    sortedGroups.forEach((key) => {
      sortedGroupedMap[key] = grouped[key];
    });

    setFilteredOptions(sortedGroupedMap);
    setFocusedIndex(0);
  }, [queryTerm, searchResponse, selectedDocType]);

  const flattenedOptions = Object.entries(filteredOptions)
    .filter(([docType]) => !collapsedGroups[docType])
    .map(([, items]) => items)
    .flat();

  const handleOptionClick = (option) => {
    if (option.isAction && option.action) {
      option.action();
    } else if (option.doctype && option.name) {
      const routePath = `/app/${option.doctype}/${option.name}`;
      navigate(routePath);
    }
    setIsModalOpen(false);
    setSearchTerm("");
    setSelectedDocType("All");
    setIsExpanded(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      setIsModalOpen(false);
      setSearchTerm("");
      setSelectedDocType("All");
      setIsExpanded(false);
      return;
    }

    if (flattenedOptions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocusedIndex((prev) => (prev + 1) % flattenedOptions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIndex(
        (prev) =>
          (prev - 1 + flattenedOptions.length) % flattenedOptions.length,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (flattenedOptions[focusedIndex]) {
        handleOptionClick(flattenedOptions[focusedIndex]);
      }
    }
  };

  useEffect(() => {
    if (listContainerRef.current) {
      const activeElement = listContainerRef.current.querySelector(
        "[data-active='true']",
      );
      if (activeElement) {
        activeElement.scrollIntoView({ block: "nearest" });
      }
    }
  }, [focusedIndex]);

  const toggleGroupCollapse = (docType) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [docType]: !prev[docType],
    }));
  };

  const hasResults = Object.keys(filteredOptions).length > 0;
  let globalItemIndex = 0;

  const reorderedDocTypes = [...allowedDocTypes].sort((a, b) => {
    const aHasResults = filteredOptions[a] !== undefined;
    const bHasResults = filteredOptions[b] !== undefined;
    if (aHasResults && !bHasResults) return -1;
    if (!aHasResults && bHasResults) return 1;
    return 0;
  });

  const visibleDocTypes = isExpanded
    ? reorderedDocTypes
    : reorderedDocTypes.slice(0, 10);
  const hasMore = reorderedDocTypes.length > 10;

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className={`flex items-center justify-between text-sm text-gray-500 bg-gray-50 hover:bg-gray-100 px-3 py-2 rounded-xl border border-gray-200 transition-all duration-200 ${
          isCollapsed ? "justify-center w-10 h-10 p-0 rounded-full" : "w-full"
        }`}
      >
        <div className="flex items-center gap-x-2">
          <FontAwesomeIcon icon={faSearch} className="text-purple-500" />
          {!isCollapsed && <span className="text-gray-400">Search</span>}
        </div>
        {!isCollapsed && (
          <kbd className="hidden md:inline-block bg-white px-1.5 py-0.5 text-[10px] font-medium text-gray-400 border border-gray-200 rounded shadow-sm">
            {navigator.userAgent.indexOf("Mac") !== -1 ? "⌘K" : "Ctrl+K"}
          </kbd>
        )}
      </button>

      {isModalOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-start justify-center pt-[5vh]"
          onClick={() => {
            setIsModalOpen(false);
            setSearchTerm("");
            setSelectedDocType("All");
            setIsExpanded(false);
          }}
        >
          <div
            className="bg-white w-full max-w-7xl rounded-2xl shadow-2xl border border-gray-100 overflow-hidden mx-4 flex flex-col h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-5 border-b border-gray-100 shrink-0">
              <div className="flex items-center gap-x-4 grow">
                <FontAwesomeIcon
                  icon={faSearch}
                  className="text-purple-500 text-xl"
                />
                <input
                  ref={inputRef}
                  type="text"
                  className="w-full text-lg text-gray-800 placeholder-gray-400 focus:outline-none"
                  placeholder="Search views, fields, actions or calculations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
              </div>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setSearchTerm("");
                  setSelectedDocType("All");
                  setIsExpanded(false);
                }}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                <FontAwesomeIcon icon={faTimes} className="text-xl" />
              </button>
            </div>

            {reorderedDocTypes.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 p-3 bg-gray-50 border-b border-gray-100 shrink-0">
                <button
                  onClick={() => setSelectedDocType("All")}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all shrink-0 ${
                    selectedDocType === "All"
                      ? "bg-purple-600 text-white shadow-sm"
                      : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
                  }`}
                >
                  All Results
                </button>
                {visibleDocTypes.map((type) => {
                  const isSelected = selectedDocType === type;
                  const hasMatchesInResults =
                    filteredOptions[type] !== undefined;

                  return (
                    <button
                      key={type}
                      onClick={() => setSelectedDocType(type)}
                      className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all shrink-0 relative ${
                        isSelected
                          ? "bg-purple-600 text-white shadow-sm"
                          : hasMatchesInResults
                            ? "bg-purple-50 text-purple-700 border border-purple-300 shadow-sm font-bold ring-2 ring-purple-600/20 animate-pulse"
                            : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
                      }`}
                    >
                      {type}
                      {hasMatchesInResults && !isSelected && (
                        <span className="absolute -top-1 -right-1 w-2 h-2 bg-purple-600 rounded-full" />
                      )}
                    </button>
                  );
                })}
                {hasMore && (
                  <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border border-purple-200 bg-purple-50 text-purple-600 hover:bg-purple-100 transition-all shrink-0 shadow-sm"
                  >
                    <span>
                      {isExpanded
                        ? "Less"
                        : `+${reorderedDocTypes.length - 10} More`}
                    </span>
                    <FontAwesomeIcon
                      icon={isExpanded ? faChevronUp : faChevronDown}
                      className="text-[10px]"
                    />
                  </button>
                )}
              </div>
            )}

            <div
              ref={listContainerRef}
              className="overflow-y-auto p-6 bg-gray-50/40 grow"
            >
              {queryTerm.length > 1 ? (
                hasResults ? (
                  <div className="flex flex-col gap-y-6 max-w-none">
                    {Object.entries(filteredOptions).map(([docType, items]) => {
                      const isCollapsedGroup = collapsedGroups[docType];
                      const isTargetDocType = docType === selectedDocType;

                      return (
                        <div
                          key={docType}
                          className={`flex flex-col gap-y-2 ${
                            isTargetDocType
                              ? "border-2 border-purple-200 p-4 rounded-2xl bg-purple-50/30 shadow-sm"
                              : ""
                          }`}
                        >
                          <div
                            onClick={() => toggleGroupCollapse(docType)}
                            className="flex items-center justify-between px-1 text-xs font-bold text-purple-600 uppercase tracking-wider cursor-pointer select-none group"
                          >
                            <div className="flex items-center gap-x-2">
                              <FontAwesomeIcon
                                icon={faTags}
                                className="opacity-70"
                              />
                              <span
                                className={
                                  isTargetDocType
                                    ? "text-sm text-purple-800 font-extrabold"
                                    : ""
                                }
                              >
                                {docType} {isTargetDocType && "(Active Filter)"}
                              </span>
                              <span className="bg-purple-100 text-purple-700 rounded-full px-2 py-0.5 text-[10px] normal-case font-bold">
                                {items.length}
                              </span>
                            </div>
                            <FontAwesomeIcon
                              icon={
                                isCollapsedGroup ? faChevronDown : faChevronUp
                              }
                              className="text-gray-400 group-hover:text-purple-600 transition-colors"
                            />
                          </div>

                          {!isCollapsedGroup && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 bg-white border border-gray-150 rounded-xl p-1.5 shadow-sm w-full">
                              {items.map((option) => {
                                const isCurrentFocused =
                                  globalItemIndex === focusedIndex;
                                const currentGlobalIndex = globalItemIndex;
                                globalItemIndex++;

                                return (
                                  <div
                                    key={currentGlobalIndex}
                                    data-active={isCurrentFocused}
                                    className={`flex items-center justify-between gap-x-4 px-4 py-3 rounded-lg cursor-pointer transition-all duration-150 text-left group ${
                                      isCurrentFocused
                                        ? "bg-purple-600 text-white"
                                        : "hover:bg-gray-50"
                                    }`}
                                    onClick={() => handleOptionClick(option)}
                                    onMouseEnter={() =>
                                      setFocusedIndex(currentGlobalIndex)
                                    }
                                  >
                                    <div className="flex items-center gap-x-4 min-w-0 grow">
                                      <FontAwesomeIcon
                                        icon={option.icon || faFolder}
                                        className={`w-4 text-center shrink-0 transition-colors ${
                                          isCurrentFocused
                                            ? "text-purple-200"
                                            : "text-gray-400 group-hover:text-purple-500"
                                        }`}
                                      />
                                      <div className="flex flex-col min-w-0">
                                        <span
                                          className={`text-sm font-semibold truncate ${
                                            isCurrentFocused
                                              ? "text-white"
                                              : "text-gray-900"
                                          }`}
                                        >
                                          {option.title || option.name}
                                        </span>
                                        {option.content && (
                                          <span
                                            className={`text-xs truncate mt-0.5 max-w-xl ${
                                              isCurrentFocused
                                                ? "text-purple-200"
                                                : "text-gray-400"
                                            }`}
                                          >
                                            {option.content.replace(
                                              /\|\|\|/g,
                                              "•",
                                            )}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <span
                                      className={`text-[11px] font-mono px-2 py-0.5 rounded shrink-0 transition-colors ${
                                        isCurrentFocused
                                          ? "bg-purple-700 text-purple-100"
                                          : "bg-gray-100 text-gray-500 group-hover:bg-purple-100 group-hover:text-purple-700"
                                      }`}
                                    >
                                      {option.name}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : isValidating ? (
                  <div className="flex items-center justify-center h-full text-sm text-gray-400">
                    Searching...
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-sm text-gray-400">
                    No matches found for "{searchTerm}" under the selected
                    scope.
                  </div>
                )
              ) : (
                <div className="flex items-center justify-center h-full text-sm text-gray-400">
                  Type to begin searching modules, documents, or execute
                  formulas...
                </div>
              )}
            </div>

            <div className="bg-gray-50 px-5 py-3 border-t border-gray-100 text-xs text-gray-500 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <div className="flex items-center gap-x-2 text-[11px] text-gray-400">
                  <span>↑↓ to navigate</span>
                  <span>•</span>
                  <span>↵ to select</span>
                  <span>•</span>
                  <span>Esc to close</span>
                </div>

                {queryTerm.length > 1 && (
                  <div className="flex items-center gap-x-2 border-l border-gray-200 pl-4">
                    <FontAwesomeIcon
                      icon={faSlidersH}
                      className="text-gray-400 text-[11px]"
                    />
                    <span className="text-[11px] font-medium text-gray-500">
                      Per Page:
                    </span>
                    <select
                      value={limit}
                      onChange={(e) => setLimit(Number(e.target.value))}
                      className="bg-white border border-gray-200 rounded px-1.5 py-0.5 text-xs text-gray-600 focus:outline-none focus:border-purple-500 font-medium shadow-sm"
                    >
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                      <option value={500}>500</option>
                      <option value={1000}>1000</option>
                      <option value={2500}>2500</option>
                    </select>
                  </div>
                )}
              </div>

              {queryTerm.length > 1 &&
                (searchResponse?.message?.length > 0 || start > 0) && (
                  <div className="flex items-center gap-x-3">
                    <button
                      disabled={start === 0}
                      onClick={() =>
                        setStart((prev) => Math.max(0, prev - limit))
                      }
                      className="flex items-center gap-x-1 px-3 py-1 text-xs font-medium rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:hover:bg-white transition-all shadow-sm"
                    >
                      <FontAwesomeIcon
                        icon={faArrowLeft}
                        className="text-[10px]"
                      />
                      <span>Prev</span>
                    </button>
                    <span className="text-xs font-medium text-gray-500">
                      Showing results {start + 1} –{" "}
                      {start + (searchResponse?.message?.length || 0)}
                    </span>
                    <button
                      disabled={
                        !searchResponse?.message ||
                        searchResponse.message.length < limit
                      }
                      onClick={() => setStart((prev) => prev + limit)}
                      className="flex items-center gap-x-1 px-3 py-1 text-xs font-medium rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:hover:bg-white transition-all shadow-sm"
                    >
                      <span>Next</span>
                      <FontAwesomeIcon
                        icon={faArrowRight}
                        className="text-[10px]"
                      />
                    </button>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Search;
