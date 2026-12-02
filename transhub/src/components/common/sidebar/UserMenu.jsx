import CustomTooltip from "@/components/tooltip/CustomTooltip";
import { useCompany } from "@/contexts/CompanyContext";
import { useUser } from "@/contexts/UserContext";
import { Modal } from "@/components/pages/common/ui";
import { faSignOutAlt, faUserShield } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  Building2,
  ChevronDown,
  LogOut,
  Settings2,
  UserCog,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import RemindersIcon from "./RemindersIcon";

const UserMenu = ({ isCollapsed, onLogoutClick }) => {
  const { userData } = useUser();
  const { company, companies, loading, switchCompany } = useCompany();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (!userData) return null;

  const getInitials = () => {
    if (userData.full_name) {
      const parts = userData.full_name.trim().split(" ");
      if (parts.length > 1) {
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
      }
      return parts[0].slice(0, 2).toUpperCase();
    }
    return userData.email ? userData.email.slice(0, 2).toUpperCase() : "US";
  };

  const editUser = () => {
    setOpen(false);
    navigate(`/app/User/${encodeURIComponent(userData.username)}`);
  };

  const actionChip =
    "flex h-8 min-w-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200/70 bg-white px-1.5 text-[10px] font-semibold text-slate-500 transition-colors hover:border-purple-200 hover:bg-purple-50/40 hover:text-purple-700";

  return (
    <>
      {isCollapsed ? (
        <div className="flex w-full flex-col items-center gap-2 rounded-2xl border border-slate-100 bg-white p-2 shadow-sm">
          <button
            type="button"
            onClick={() => setOpen(true)}
            title="Account & defaults"
            className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-purple-600 via-indigo-600 to-violet-600 text-xs font-bold text-white shadow-sm transition-transform duration-300 hover:scale-105"
          >
            {userData.user_image ? (
              <img
                src={userData.user_image}
                alt={userData.full_name}
                className="h-full w-full object-cover"
              />
            ) : (
              getInitials()
            )}
          </button>

          <RemindersIcon isCollapsed />

          <CustomTooltip content="Sign Out" isCollapsed forceShow>
            <button
              onClick={onLogoutClick}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/60 bg-white text-slate-400 shadow-sm transition-colors hover:border-rose-200 hover:bg-rose-50/40 hover:text-rose-600"
            >
              <FontAwesomeIcon icon={faSignOutAlt} className="text-sm" />
            </button>
          </CustomTooltip>
        </div>
      ) : (
        <div className="w-full rounded-2xl border border-slate-100 bg-gradient-to-b from-slate-50 to-white p-2.5 shadow-sm">
          <button
            type="button"
            onClick={() => setOpen(true)}
            title={userData.full_name || userData.username}
            className="group flex w-full items-start gap-2.5 text-left"
          >
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-purple-200/20 bg-gradient-to-br from-purple-600 via-indigo-600 to-violet-600 text-xs font-bold text-white shadow-sm transition-transform duration-300 group-hover:scale-105">
              {userData.user_image ? (
                <img
                  src={userData.user_image}
                  alt={userData.full_name}
                  className="h-full w-full object-cover"
                  onError={(event) => {
                    event.target.onerror = null;
                    event.target.style.display = "none";
                  }}
                />
              ) : null}
              <span
                className={
                  userData.user_image
                    ? "absolute inset-0 -z-10 flex items-center justify-center bg-gradient-to-br from-purple-600 to-indigo-600"
                    : ""
                }
              >
                {getInitials()}
              </span>
            </span>

            <span className="flex min-w-0 flex-1 flex-col">
              <span className="line-clamp-2 break-words text-xs font-bold leading-snug tracking-tight text-slate-800">
                {userData.full_name || userData.username}
              </span>
              <span className="mt-0.5 truncate text-[10px] font-medium text-slate-400">
                {userData.email}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setOpen(true)}
            title={`Working company: ${company || "not set"}`}
            className="mt-2 flex w-full items-center gap-1.5 rounded-lg bg-purple-50/70 px-2 py-1 text-[10px] font-semibold text-purple-700 transition-colors hover:bg-purple-100"
          >
            <Building2 size={11} className="shrink-0" />
            <span className="truncate">{company || "No company"}</span>
          </button>

          <div className="mt-2 grid grid-cols-3 gap-1 border-t border-slate-100 pt-2">
            <button type="button" onClick={() => setOpen(true)} className={actionChip}>
              <Settings2 size={13} className="shrink-0" />
              <span className="truncate">Account</span>
            </button>

            <RemindersIcon variant="bar" />

            <button
              type="button"
              onClick={onLogoutClick}
              className={`${actionChip} hover:border-rose-200 hover:bg-rose-50/40 hover:text-rose-600`}
            >
              <FontAwesomeIcon icon={faSignOutAlt} className="text-[11px]" />
              <span className="truncate">Out</span>
            </button>
          </div>
        </div>
      )}

      <Modal
        open={open}
        title="Account & defaults"
        onClose={() => setOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-purple-300 hover:text-purple-700"
            >
              Close
            </button>
            <button
              type="button"
              onClick={editUser}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-purple-500/25 transition hover:brightness-110"
            >
              <UserCog size={15} /> Edit user
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-purple-600 via-indigo-600 to-violet-600 text-sm font-bold text-white">
              {userData.user_image ? (
                <img
                  src={userData.user_image}
                  alt={userData.full_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials()
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-800">
                {userData.full_name || userData.username}
              </p>
              <p className="truncate text-xs text-slate-500">{userData.email}</p>
              {userData.role_profile_name ? (
                <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-purple-700">
                  <FontAwesomeIcon icon={faUserShield} className="text-[9px]" />
                  {userData.role_profile_name}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="account-company"
              className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-purple-400"
            >
              <Building2 size={12} /> Working company
            </label>
            <div className="relative">
              <select
                id="account-company"
                value={company || ""}
                disabled={loading || !companies.length}
                onChange={(event) => switchCompany(event.target.value)}
                className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-8 text-sm font-semibold text-slate-700 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100 disabled:bg-slate-50"
              >
                {companies.length ? null : <option value="">No company</option>}
                {companies.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">
              Saved as your session default. The page reloads so every document uses it.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onLogoutClick?.();
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50/60 px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
          >
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </Modal>
    </>
  );
};

export default UserMenu;
