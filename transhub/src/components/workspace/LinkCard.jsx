import { faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Link } from "react-router-dom";

const DEFAULT_BASE_CLASSES =
  "w-full flex flex-row items-center justify-between pl-2 py-2 pr-3 hover:pr-2 min-w-0 break-words";
const DEFAULT_ICON_CONTAINER_CLASSES =
  "flex items-center justify-center w-6 h-6 text-center rounded-lg";
const DEFAULT_ARROW_ICON_CONTAINER_CLASSES =
  "flex items-center justify-center rounded-full h-6 w-6";
const DEFAULT_TEXT_CLASSES = "font-semibold text-base mb-1";
const DEFAULT_ICON_CLASSES = "h-4 w-4 text-white";
const DEFAULT_ARROW_ICON_CLASSES = "text-white text-sm";
const DEFAULT_LINK_CARD_CONTAINER_CLASSES =
  "shadow-soft-xl rounded-2xl bg-clip-border text-center";

const DEFAULT_ICON_BG = "bg-gradient-to-tl from-purple-700 to-pink-500";
const DEFAULT_BG_COLOR = "bg-white";

const LinkCard = ({
  title,
  icon,
  href,
  iconBg = DEFAULT_ICON_BG,
  bgColor = DEFAULT_BG_COLOR,
  tooltipContent,
  iconClassName = "",
  textClassName = DEFAULT_TEXT_CLASSES,
  className = "",
  baseClassName = DEFAULT_BASE_CLASSES,
  iconContainerClassName = DEFAULT_ICON_CONTAINER_CLASSES,
  arrowClassName = "",
  textClassNameOverride = DEFAULT_TEXT_CLASSES,
  linkCardContainerClassName = DEFAULT_LINK_CARD_CONTAINER_CLASSES,
}) => {
  const cleanHref =
    href && href.startsWith("//") ? href.replace(/^\/+/, "/") : href || "/";

  return (
    <div className={`w-full ${className}`}>
      <Link
        to={cleanHref}
        className={`${baseClassName} ${bgColor} ${linkCardContainerClassName}`}
      >
        <div className="flex flex-row items-center justify-center gap-x-2">
          <div className={`${iconContainerClassName} ${iconBg}`}>
            <FontAwesomeIcon
              icon={icon}
              className={`${DEFAULT_ICON_CLASSES} ${iconClassName}`}
            />
          </div>
          <p className={`${textClassNameOverride}`}>{title}</p>
        </div>
        <div
          className={`${DEFAULT_ARROW_ICON_CONTAINER_CLASSES} ${arrowClassName} `}
        >
          <FontAwesomeIcon
            icon={faArrowRight}
            className={DEFAULT_ARROW_ICON_CLASSES}
          />
        </div>
      </Link>
    </div>
  );
};

export default LinkCard;
