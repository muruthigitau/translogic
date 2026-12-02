import CustomTooltip from "@/components/tooltip/CustomTooltip";
import { useData } from "@/contexts/DataContext";
import { faBell } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useFrappeGetCall } from "frappe-react-sdk";
import { useEffect, useState } from "react";
import NotificationModal from "./NotificationModal";

const RemindersIcon = ({ isCollapsed, variant = "icon" }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { setNotifications } = useData();

  const { data: responseData, mutate: refreshNotifications } = useFrappeGetCall(
    "frappe.desk.doctype.notification_log.notification_log.get_notification_logs",
    { limit: 500 },
    "frappe-notifications-list",
  );

  const logs = responseData?.message?.notification_logs || [];

  useEffect(() => {
    if (responseData && typeof setNotifications === "function") {
      setNotifications(logs);
    }
  }, [responseData, logs, setNotifications]);

  const unreadCount = logs.filter((log) => log.read === 0).length;
  const hasUnread = unreadCount > 0;
  const helperText = hasUnread
    ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
    : "Notifications";

  const bell = (
    <FontAwesomeIcon
      icon={faBell}
      className={`text-sm ${
        hasUnread ? "animate-[bellRing_2.4s_ease-in-out_infinite]" : ""
      }`}
    />
  );

  const iconButton = (
    <button
      type="button"
      onClick={() => setIsModalOpen(true)}
      aria-label="Notifications"
      className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border shadow-sm transition-all duration-200 ${
        hasUnread
          ? "bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 border-transparent text-white shadow-purple-500/30 hover:shadow-md"
          : "bg-white text-slate-500 border-slate-200/60 hover:text-purple-700 hover:border-purple-200 hover:shadow"
      }`}
    >
      {bell}

      {hasUnread && (
        <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white shadow-sm">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </button>
  );

  const barButton = (
    <button
      type="button"
      onClick={() => setIsModalOpen(true)}
      aria-label={helperText}
      title={helperText}
      className={`flex h-8 min-w-0 items-center justify-center gap-1.5 rounded-lg border px-1.5 text-[10px] font-semibold transition-colors ${
        hasUnread
          ? "border-transparent bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 text-white shadow-sm shadow-purple-500/30"
          : "border-slate-200/70 bg-white text-slate-500 hover:border-purple-200 hover:bg-purple-50/40 hover:text-purple-700"
      }`}
    >
      <span className="text-[11px]">{bell}</span>
      <span className="truncate">Alerts</span>
      {hasUnread ? (
        <span className="rounded-full bg-rose-500 px-1 text-[9px] font-bold leading-4 text-white">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      ) : null}
    </button>
  );

  return (
    <>
      {variant === "bar" ? (
        barButton
      ) : (
        <CustomTooltip content={helperText} isCollapsed={isCollapsed} forceShow={true}>
          {iconButton}
        </CustomTooltip>
      )}

      <style>{`
        @keyframes bellRing {
          0%, 100% { transform: rotate(0deg); }
          5% { transform: rotate(14deg); }
          10% { transform: rotate(-11deg); }
          15% { transform: rotate(9deg); }
          20% { transform: rotate(-6deg); }
          25%, 100% { transform: rotate(0deg); }
        }
      `}</style>

      <NotificationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        notifications={logs}
        refreshNotifications={refreshNotifications}
      />
    </>
  );
};

export default RemindersIcon;
