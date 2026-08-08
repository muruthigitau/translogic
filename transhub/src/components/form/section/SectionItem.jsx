import { faChevronDown, faChevronUp } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import clsx from "clsx";
import { useCallback, useState } from "react";
import ColumnItem from "./ColumnItem";

const SectionItem = ({ section }) => {
  const [isCollapsed, setIsCollapsed] = useState(section.collapsible === 1);

  const toggleCollapse = useCallback(() => {
    if (section.collapsible === 1) {
      setIsCollapsed((prev) => !prev);
    }
  }, [section.collapsible]);

  return (
    <div className={clsx("border-b-[1px] border-gray-400 px-2 py-1")}>
      {section?.label && (
        <div
          className="flex flex-row w-full h-fit justify-between items-center cursor-pointer"
          onClick={toggleCollapse}
        >
          <h4 className="text-base font-medium py-2 flex items-center">
            {section.label || ""}
            {section.collapsible === 1 && (
              <span
                className="ml-2 text-gray-600"
                aria-label={isCollapsed ? "Expand section" : "Collapse section"}
              >
                <FontAwesomeIcon
                  icon={isCollapsed ? faChevronDown : faChevronUp}
                  size="sm"
                />
              </span>
            )}
          </h4>
        </div>
      )}

      {!isCollapsed && (
        <div className="flex flex-col md:flex-row md:space-x-8">
          {section?.columns?.map((column, index) => (
            <ColumnItem key={index} column={column} section={section} />
          ))}
        </div>
      )}
    </div>
  );
};

export default SectionItem;
