import CustomTooltip from "@/components/tooltip/CustomTooltip";
import { useUser } from "@/contexts/UserContext";
import { faSignOutAlt, faUserShield } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Link } from "react-router-dom";
import RemindersIcon from "./RemindersIcon";

const UserMenu = ({ isCollapsed, onLogoutClick }) => {
  const { userData } = useUser();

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

  const tooltipContent = (
    <div className="flex flex-col gap-1.5 p-1 max-w-[220px]">
      <div className="flex items-center gap-2 border-b border-slate-100/10 pb-1.5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/20 font-bold text-xs">
          {getInitials()}
        </div>
        <div className="flex flex-col min-w-0">
          <span className="font-bold text-xs truncate">
            {userData.full_name || userData.username}
          </span>
          <span className="text-[10px] text-slate-100 truncate">
            {userData.email}
          </span>
        </div>
      </div>
      {userData.role_profile_name && (
        <div className="flex items-center gap-1.5 text-[10px] text-purple-200 font-medium bg-purple-500/10 px-1.5 py-0.5 rounded">
          <FontAwesomeIcon icon={faUserShield} className="text-[9px]" />
          <span className="truncate">{userData.role_profile_name}</span>
        </div>
      )}
    </div>
  );

  return (
    <div
      className={`flex items-center justify-between bg-gradient-to-b from-slate-50 to-white border border-slate-100 p-2 rounded-2xl w-full gap-2 shadow-sm transition-all duration-300 ${
        isCollapsed ? "flex-col p-2" : "flex-row"
      }`}
    >
      <div
        className={`flex items-center gap-2.5 overflow-hidden ${isCollapsed ? "w-full justify-center" : "flex-1"}`}
      >
        <CustomTooltip
          content={tooltipContent}
          isCollapsed={isCollapsed}
          forceShow={true}
        >
          <Link
            to={`/app/User/${userData.username}`}
            className="group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl overflow-hidden bg-gradient-to-br from-purple-600 via-indigo-600 to-violet-600 text-white font-bold text-xs shadow-sm border border-purple-200/20 transition-all duration-300 hover:scale-105 hover:shadow-md hover:shadow-purple-500/10"
          >
            {userData.user_image ? (
              <img
                src={userData.user_image}
                alt={userData.full_name}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.style.display = "none";
                }}
              />
            ) : null}
            <span
              className={
                userData.user_image
                  ? "absolute inset-0 flex items-center justify-center bg-gradient-to-br from-purple-600 to-indigo-600 -z-10"
                  : ""
              }
            >
              {getInitials()}
            </span>
          </Link>
        </CustomTooltip>

        {!isCollapsed && (
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-xs font-bold text-slate-800 truncate leading-tight tracking-tight">
              {userData.full_name || userData.username}
            </span>
            <span className="text-[10px] font-medium text-slate-400 truncate leading-normal mt-0.5">
              {userData.email}
            </span>
          </div>
        )}
      </div>

      <div
        className={`flex items-center gap-1.5 ${isCollapsed ? "flex-col mt-2 w-full" : ""}`}
      >
        <RemindersIcon isCollapsed={isCollapsed} />

        <CustomTooltip
          content="Sign Out"
          isCollapsed={isCollapsed}
          forceShow={true}
        >
          <button
            onClick={onLogoutClick}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-slate-400 border border-slate-200/60 shadow-sm transition-all duration-200 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50/40 hover:shadow"
          >
            <FontAwesomeIcon icon={faSignOutAlt} className="text-sm" />
          </button>
        </CustomTooltip>
      </div>
    </div>
  );
};

export default UserMenu;
