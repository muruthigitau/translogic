import Search from "@/components/common/sidebar/Search";
import { useNavbar } from "@/contexts/NavbarContext";
import useAppLogo from "@/hooks/useAppLogo";
import useBranding from "@/hooks/useBranding";
import { ChevronLeft } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getParentRoute, isRootRoute } from "./navConfig";

const decode = (value = "") => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/**
 * Sticky mobile top bar: brand on list roots, back + page title on documents,
 * plus global search. The module drawer lives in the bottom tab bar ("More") so
 * it is not duplicated here.
 */
const MobileAppBar = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { dashboardText } = useNavbar();
  const { pageTitle, appName } = useBranding();
  const logoUrl = useAppLogo();

  const isRoot = isRootRoute(pathname);
  const segments = pathname.split("/").filter(Boolean);
  const lastSegment = decode(segments[segments.length - 1] || "");
  const isNewRecord = lastSegment === "new";
  const moduleName = dashboardText || pageTitle || "Details";

  const title = isRoot
    ? appName || "Home"
    : isNewRecord
      ? `New ${moduleName}`
      : lastSegment && lastSegment !== "new"
        ? lastSegment
        : moduleName;

  const goBack = () => {
    // react-router stores the in-app history index; deep links start at 0 so we
    // fall back to the parent list route instead of leaving the app.
    const index = window.history.state?.idx;
    if (typeof index === "number" && index > 0) navigate(-1);
    else navigate(getParentRoute(pathname));
  };

  return (
    <header className="mobile-safe-top sticky top-0 z-[900] shrink-0 border-b border-slate-200/70 bg-white/90 backdrop-blur-md">
      <div className="flex h-14 items-center gap-1 px-2">
        {isRoot ? (
          <Link
            to="/"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl active:bg-slate-100"
            aria-label={appName || "Home"}
          >
            <img
              src={logoUrl}
              alt={appName ? `${appName} logo` : "App logo"}
              className="h-8 w-auto object-contain"
            />
          </Link>
        ) : (
          <button
            type="button"
            onClick={goBack}
            aria-label="Go back"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors active:bg-slate-100"
          >
            <ChevronLeft size={22} />
          </button>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold leading-tight tracking-tight text-slate-900">
            {title}
          </p>
          {!isRoot && pageTitle && pageTitle !== title ? (
            <p className="truncate text-[11px] leading-tight text-slate-400">
              {pageTitle}
            </p>
          ) : (
            <p className="truncate text-[11px] leading-tight text-slate-400">
              {new Date().toLocaleDateString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Search isCollapsed />
        </div>
      </div>
    </header>
  );
};

export default MobileAppBar;
