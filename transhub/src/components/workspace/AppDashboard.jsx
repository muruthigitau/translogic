import { useUser } from "@/contexts/UserContext";
import { ALL_MODULES } from "@/components/mobile/navConfig";
import {
  faArrowRight,
  faCartShopping,
  faFileInvoice,
  faList,
  faMoneyBillTransfer,
  faPerson,
  faPlus,
  faQuoteLeft,
  faSailboat,
  faTruckLoading,
  faTruckPickup,
  faUserShield,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Link } from "react-router-dom";

const accents = [
  { text: "#DB2777", bg: "#FDF2F8", border: "#FBCFE8" },
  { text: "#9333EA", bg: "#F5F3FF", border: "#E9D5FF" },
  { text: "#DC2626", bg: "#FEF2F2", border: "#FECACA" },
];

const moduleCategories = [
  {
    label: "Master Data",
    modules: [
      { text: "Customer", icon: faPerson, baseLink: "/app/Customer" },
      { text: "Supplier", icon: faSailboat, baseLink: "/app/Supplier" },
      {
        text: "Crossborder Item",
        icon: faCartShopping,
        baseLink: "/app/Crossborder Item",
      },
      {
        text: "Crossborder",
        icon: faTruckLoading,
        baseLink: "/crossborder",
      },
    ],
  },
  {
    label: "Sales",
    modules: [
      { text: "Quotation", icon: faQuoteLeft, baseLink: "/quotation" },
      {
        text: "Sales Order",
        icon: faFileInvoice,
        baseLink: "/sales-order",
      },
      {
        text: "Sales Invoice",
        icon: faFileInvoice,
        baseLink: "/sales-invoice",
      },
      {
        text: "Delivery Note",
        icon: faTruckPickup,
        baseLink: "/delivery-note",
      },
      {
        text: "Payment Entry",
        icon: faMoneyBillTransfer,
        baseLink: "/payment-entry",
      },
    ],
  },
];

const AppDashboard = () => {
  const { userData } = useUser();

  const getInitials = () => {
    if (userData?.full_name) {
      const parts = userData.full_name.trim().split(" ");
      if (parts.length > 1) {
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
      }
      return parts[0].slice(0, 2).toUpperCase();
    }
    return userData?.email ? userData.email.slice(0, 2).toUpperCase() : "US";
  };

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  let accentIndex = 0;
  const nextAccent = () => accents[accentIndex++ % accents.length];

  return (
    <div className="min-h-full w-full bg-slate-50">
      <div className="max-w-8xl mx-auto w-full pb-8 md:pb-10 antialiased">
        {userData && (
          <>
            <div
              className="relative flex items-center mx-4 mt-4 md:mt-8 p-0 bg-center bg-cover min-h-24 md:min-h-28 rounded-2xl"
              style={{
                backgroundImage: "url('/img/curved-images/curved0.jpg')",
                backgroundPositionY: "50%",
              }}
            >
              <span className="absolute inset-0 bg-gradient-to-tl from-purple-700 to-pink-500 opacity-90 rounded-2xl" />
            </div>

            <div
              style={{ zIndex: 2 }}
              className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-6 mx-6 md:mx-10 -mt-10 px-6 py-5 border-0 shadow-blur rounded-2xl bg-white bg-clip-border backdrop-blur-2xl backdrop-saturate-200"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-tl from-purple-700 to-pink-500 text-white font-bold text-lg shadow-md">
                  {userData.user_image ? (
                    <img
                      src={userData.user_image}
                      alt={userData.full_name}
                      className="h-full w-full object-cover rounded-full"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.style.display = "none";
                      }}
                    />
                  ) : (
                    <span>{getInitials()}</span>
                  )}
                </div>

                <div className="flex flex-col min-w-0">
                  <span className="text-[10px] uppercase tracking-[0.2em] font-semibold text-pink-600/70">
                    {today}
                  </span>
                  <h1 className="text-lg md:text-xl font-bold tracking-tight text-slate-900 truncate mt-1">
                    {userData.full_name || userData.username}
                  </h1>
                  <p className="text-xs font-medium text-slate-500 truncate mt-0.5">
                    {userData.email}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-4 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                {userData.role_profile_name && (
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold px-2.5 py-1.5 rounded-full max-w-[180px] text-purple-700 bg-purple-50 border border-purple-100">
                    <FontAwesomeIcon icon={faUserShield} className="shrink-0" />
                    <span className="truncate">
                      {userData.role_profile_name}
                    </span>
                  </div>
                )}

                <Link
                  to={`/app/User/${userData.username}`}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full text-white bg-gradient-to-tl from-purple-700 to-pink-500 hover:opacity-90 transition-opacity duration-150"
                >
                  <span>Profile</span>
                  <FontAwesomeIcon
                    icon={faArrowRight}
                    className="text-[10px]"
                  />
                </Link>
              </div>
            </div>
          </>
        )}

        <div className="mt-6 grid grid-cols-2 gap-2.5 px-4 md:hidden">
          {ALL_MODULES.map((module) => (
            <Link
              key={module.label}
              to={module.to}
              className="flex flex-col gap-2 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm shadow-slate-200/60 transition-all active:scale-[0.98] active:bg-slate-50"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                <FontAwesomeIcon icon={module.icon} className="text-[14px]" />
              </span>
              <span className="truncate text-xs font-semibold text-slate-800">
                {module.label}
              </span>
              <span className="text-[10px] font-medium text-slate-400">
                Open list
              </span>
            </Link>
          ))}
        </div>

        <div className="hidden flex-col gap-7 mt-8 px-4 md:flex md:px-10">
          {moduleCategories.map((group) => (
            <div key={group.label} className="flex flex-col gap-2.5">
              <div className="flex items-center gap-3 px-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-purple-600">
                  {group.label}
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
                {group.modules.map((module, i) => {
                  const accent = nextAccent();
                  return (
                    <div
                      key={module.text}
                      className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 transition-colors duration-150 ${
                        i === 0 ? "" : "border-t border-slate-100"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                          style={{
                            background: accent.bg,
                            color: accent.text,
                            border: `1px solid ${accent.border}`,
                          }}
                        >
                          <FontAwesomeIcon
                            icon={module.icon}
                            className="text-sm"
                          />
                        </div>
                        <h3 className="font-semibold text-sm tracking-tight truncate text-slate-800">
                          {module.text}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2 sm:w-auto w-full pl-[52px] sm:pl-0">
                        <Link
                          to={module.baseLink}
                          className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold rounded-full border border-slate-200 text-slate-600 bg-white hover:bg-slate-50 transition-colors min-w-[84px]"
                        >
                          <FontAwesomeIcon
                            icon={faList}
                            className="text-[10px]"
                          />
                          <span>View list</span>
                        </Link>
                        <Link
                          to={`${module.baseLink}/new`}
                          className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold rounded-full text-white transition-colors min-w-[84px]"
                          style={{ background: accent.text }}
                        >
                          <FontAwesomeIcon
                            icon={faPlus}
                            className="text-[10px]"
                          />
                          <span>New</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AppDashboard;
