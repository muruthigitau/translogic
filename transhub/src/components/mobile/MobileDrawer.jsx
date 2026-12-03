import LogoutModal from "@/components/common/LogoutModal";
import { useUser } from "@/contexts/UserContext";
import useAppLogo from "@/hooks/useAppLogo";
import useBranding from "@/hooks/useBranding";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { ChevronRight, House, LogOut, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MODULE_SECTIONS } from "./navConfig";

const getInitials = (userData) => {
  const name = userData?.full_name || userData?.username;
  if (!name) return "US";
  const parts = name.trim().split(" ");
  if (parts.length > 1) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
};

/**
 * Slide-in module drawer for phones. Mirrors the desktop sidebar but with
 * thumb-sized rows grouped by section, plus the account/logout block.
 */
const MobileDrawer = ({ open, onClose }) => {
  const { pathname } = useLocation();
  const { userData, logout } = useUser();
  const logoUrl = useAppLogo();
  const { appName } = useBranding();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    // Close the drawer whenever the route changes.
    onCloseRef.current?.();
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isActive = (to) => pathname === to || pathname.startsWith(`${to}/`);

  return (
    <div className="fixed inset-0 z-[1250] md:hidden">
      <button
        type="button"
        aria-label="Close menu"
        onClick={onClose}
        className="mobile-fade-in absolute inset-0 cursor-default bg-slate-900/45 backdrop-blur-[2px]"
      />

      <aside className="mobile-drawer-in absolute inset-y-0 left-0 flex w-[86%] max-w-[336px] flex-col bg-white shadow-2xl">
        <div className="mobile-safe-top border-b border-slate-100 px-4 pb-3 pt-3">
          <div className="flex items-center justify-between gap-2">
            <Link to="/" className="flex min-w-0 items-center gap-2">
              <img
                src={logoUrl}
                alt={appName ? `${appName} logo` : "App logo"}
                className="h-9 w-auto shrink-0 object-contain"
              />
              <span className="truncate text-sm font-bold tracking-tight text-slate-800">
                {appName || "TransLogic"}
              </span>
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 active:bg-slate-200"
            >
              <X size={16} />
            </button>
          </div>

          {userData ? (
            <div className="mt-3 flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-tl from-purple-700 to-pink-500 text-[11px] font-bold text-white">
                {getInitials(userData)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-800">
                  {userData.full_name || userData.username}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {userData.role_profile_name || userData.email}
                </p>
              </div>
            </div>
          ) : null}
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
          <Link
            to="/"
            onClick={onClose}
            className={`mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
              pathname === "/" || pathname === "/home"
                ? "bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 text-white shadow-md shadow-purple-500/25"
                : "text-slate-700 active:bg-slate-100"
            }`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                pathname === "/" || pathname === "/home"
                  ? "bg-white/15 text-white"
                  : "bg-purple-50 text-purple-600"
              }`}
            >
              <House size={15} />
            </span>
            Dashboard
          </Link>

          {MODULE_SECTIONS.map((section) => (
            <div key={section.label} className="mt-3">
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                {section.label}
              </p>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const active = isActive(item.to);
                  return (
                    <Link
                      key={item.label}
                      to={item.to}
                      onClick={onClose}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                        active
                          ? "bg-purple-50 font-semibold text-purple-700"
                          : "font-medium text-slate-700 active:bg-slate-100"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          active
                            ? "bg-white text-purple-600 shadow-sm"
                            : "bg-slate-50 text-slate-500"
                        }`}
                      >
                        <FontAwesomeIcon
                          icon={item.icon}
                          className="text-[13px]"
                        />
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        {item.label}
                      </span>
                      <ChevronRight
                        size={15}
                        className={active ? "text-purple-400" : "text-slate-300"}
                      />
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mobile-safe-bottom border-t border-slate-100 px-3 py-3">
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2.5 text-sm font-semibold text-rose-600 transition-colors active:bg-rose-100"
          >
            <LogOut size={15} />
            Sign out
          </button>
        </div>
      </aside>

      <LogoutModal
        isOpen={confirmLogout}
        onRequestClose={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          logout?.();
        }}
      />
    </div>
  );
};

export default MobileDrawer;
