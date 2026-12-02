import { useData } from "@/contexts/DataContext";
import { useNavbar } from "@/contexts/NavbarContext";
import { useLocation } from "react-router-dom";

const DEFAULT_PAGE_TITLE = "Home";
const TITLE_SEPARATOR = " - ";

const getWindowValue = (key) => {
  if (typeof window === "undefined") return "";

  const value = window[key];
  // Ignore unrendered jinja placeholders when the entry html is served raw (vite dev).
  return typeof value === "string" && !value.includes("{{") ? value : "";
};

const humanizeSegment = (segment = "") =>
  segment
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

// Fallback title from the url, e.g. /app/sales-invoice -> "Sales Invoice".
export const getRouteTitle = (pathname = "") => {
  const segments = pathname.split("/").filter(Boolean);
  const slug = segments[0] === "app" ? segments[1] : segments[0];

  if (!slug || /^\d+$/.test(slug)) return "";
  return humanizeSegment(slug);
};

// "{title prefix} - {page title}", mirroring Frappe's website title prefix.
export const buildPageTitle = (pageTitle, titlePrefix, appName) => {
  const prefix = (titlePrefix || appName || "").trim();
  const page = (pageTitle || "").trim();

  if (!prefix) return page;
  if (!page || page.startsWith(prefix)) return page || prefix;

  return `${prefix}${TITLE_SEPARATOR}${page}`;
};

export const useBranding = () => {
  const { websiteSettings } = useData();
  const { pageInfo } = useNavbar();
  const location = useLocation();

  const titlePrefix = (
    websiteSettings?.title_prefix || getWindowValue("title_prefix")
  ).trim();
  const appName = (
    websiteSettings?.app_name || getWindowValue("app_name")
  ).trim();
  const appLogo =
    websiteSettings?.app_logo ||
    getWindowValue("app_logo") ||
    window.frappe?.boot?.app_logo_url ||
    "";

  const routeTitle = getRouteTitle(location.pathname);
  const infoTitle = pageInfo?.text || "";
  const pageTitle =
    infoTitle && infoTitle !== DEFAULT_PAGE_TITLE
      ? infoTitle
      : routeTitle || infoTitle;

  return {
    appName,
    appLogo,
    titlePrefix,
    pageTitle,
    title: buildPageTitle(pageTitle, titlePrefix, appName),
  };
};

export default useBranding;
