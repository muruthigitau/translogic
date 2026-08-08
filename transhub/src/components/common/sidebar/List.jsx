import CustomTooltip from "@/components/tooltip/CustomTooltip";
import { useNavbar } from "@/contexts/NavbarContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React, { useState } from "react";
import * as Icons from "react-icons/fa";
import { Link } from "react-router-dom";

const SidebarList = ({ icon, text, link, active: explicitActive }) => {
  const [isHovered, setIsHovered] = useState(false);
  const { dashboardText } = useNavbar();

  const isCollapsed = text === "";
  const active =
    explicitActive !== undefined ? explicitActive : dashboardText === text;

  const cleanLink =
    link && link.startsWith("//") ? link.replace(/^\/+/, "/") : link || "/";

  const isLit = isHovered || active;

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  const renderIcon = () => {
    const iconColor = isLit ? "#FFFFFF" : "#a21caf";

    if (typeof icon === "string" && Icons[icon]) {
      return React.createElement(Icons[icon], {
        className: "w-4.5 h-4.5 transition-all duration-300",
        style: { color: iconColor },
      });
    } else {
      return (
        <FontAwesomeIcon
          icon={icon}
          className="transition-all duration-300"
          style={{ color: iconColor }}
        />
      );
    }
  };

  // Fallback programmatic label generator extracted from url mapping strings
  const fallbackLabel = link ? link.split("/").pop() : "Page";

  const itemContent = (
    <Link
      to={cleanLink}
      className={`group py-2 text-sm my-0 mx-2 flex items-center whitespace-nowrap rounded-xl px-2 font-semibold transition-all duration-300 ease-out w-full ${
        isLit
          ? "bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30 translate-x-0.5"
          : "text-slate-500 bg-transparent hover:bg-purple-50/60 border border-transparent hover:border-purple-100"
      }`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {active && (
        <span className="absolute -left-2 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-fuchsia-500" />
      )}

      <div
        className={`mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-center stroke-0 text-center border transition-all duration-300 xl:p-2.5 ${
          isLit
            ? "bg-white/15 border-white/50 shadow-inner"
            : "bg-white border-purple-100/80 shadow-sm shadow-purple-200/50 group-hover:border-purple-200"
        }`}
      >
        {renderIcon()}
      </div>

      {!isCollapsed && (
        <span
          className={`ml-1 duration-300 ease-soft pointer-events-none ${
            isLit ? "text-white font-semibold" : "text-slate-700 font-medium"
          }`}
        >
          {text}
        </span>
      )}
    </Link>
  );

  return (
    <li className="mt-0.5 w-full list-none">
      <CustomTooltip content={fallbackLabel} isCollapsed={isCollapsed}>
        {itemContent}
      </CustomTooltip>
    </li>
  );
};

export default SidebarList;
