import NotificationModal from "@/components/common/sidebar/NotificationModal";
import { useFrappeGetCall } from "frappe-react-sdk";
import { Bell, House, Menu, Plus, Truck } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const WORK_PREFIXES = [
  "/crossborder",
  "/delivery-note",
  "/sales-order",
  "/sales-invoice",
  "/payment-entry",
  "/quotation",
  "/app/",
];

const TabButton = ({ active, label, badge, children, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    aria-current={active ? "page" : undefined}
    className="relative flex h-full flex-1 flex-col items-center justify-center gap-0.5 transition-colors duration-150 active:scale-95"
  >
    <span
      className={`relative flex h-8 w-12 items-center justify-center rounded-xl transition-all duration-200 ${
        active
          ? "bg-purple-50 text-purple-700"
          : "text-slate-400 active:bg-slate-100"
      }`}
    >
      {children}
      {badge ? (
        <span className="absolute -right-0.5 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white">
          {badge > 9 ? "9+" : badge}
        </span>
      ) : null}
    </span>
    <span
      className={`text-[10px] font-semibold leading-none ${
        active ? "text-purple-700" : "text-slate-400"
      }`}
    >
      {label}
    </span>
  </button>
);

/**
 * Thumb-zone navigation for phones: Home / Work / Create / Alerts / More.
 * The centre button is raised and opens the quick create sheet.
 */
const MobileTabBar = ({ onOpenMenu, onCreate }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [alertsOpen, setAlertsOpen] = useState(false);

  const { data: notificationsData, mutate: refreshNotifications } =
    useFrappeGetCall(
      "frappe.desk.doctype.notification_log.notification_log.get_notification_logs",
      { limit: 100 },
      "frappe-notifications-list",
    );

  const logs = notificationsData?.message?.notification_logs || [];
  const unreadCount = logs.filter((log) => log.read === 0).length;

  const isHome = pathname === "/" || pathname === "/home";
  const isWork = WORK_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix),
  );

  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-[1100] border-t border-slate-200/80 bg-white/95 backdrop-blur-md md:hidden">
        <div className="mobile-safe-bottom">
          <div className="relative flex h-16 items-stretch px-1">
            <TabButton active={isHome} label="Home" onClick={() => navigate("/")}>
              <House size={20} strokeWidth={isHome ? 2.4 : 1.9} />
            </TabButton>

            <TabButton
              active={isWork}
              label="Work"
              onClick={() => navigate("/crossborder")}
            >
              <Truck size={20} strokeWidth={isWork ? 2.4 : 1.9} />
            </TabButton>

            <div className="flex flex-1 items-center justify-center">
              <button
                type="button"
                onClick={onCreate}
                aria-label="Create"
                className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/40 ring-4 ring-white transition-transform active:scale-95"
              >
                <Plus size={26} strokeWidth={2.6} />
              </button>
            </div>

            <TabButton
              active={false}
              label="Alerts"
              badge={unreadCount}
              onClick={() => setAlertsOpen(true)}
            >
              <Bell size={20} strokeWidth={1.9} />
            </TabButton>

            <TabButton active={false} label="More" onClick={onOpenMenu}>
              <Menu size={20} strokeWidth={1.9} />
            </TabButton>
          </div>
        </div>
      </nav>

      <NotificationModal
        isOpen={alertsOpen}
        onClose={() => setAlertsOpen(false)}
        notifications={logs}
        refreshNotifications={refreshNotifications}
      />
    </>
  );
};

export default MobileTabBar;
