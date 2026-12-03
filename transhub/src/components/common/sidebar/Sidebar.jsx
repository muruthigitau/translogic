import LogoutModal from "@/components/common/LogoutModal";
import SidebarList from "@/components/common/sidebar/List";
import { useNavbar } from "@/contexts/NavbarContext";
import { useSidebar } from "@/contexts/SidebarContext";
import { useUser } from "@/contexts/UserContext";
import useAppLogo from "@/hooks/useAppLogo";
import useBranding from "@/hooks/useBranding";
import { fetchData } from "@/utils/Api";
import {
  faAngleDoubleRight,
  faCartShopping,
  faCommentDots,
  faDashboard,
  faFileInvoice,
  faMoneyBillTransfer,
  faPerson,
  faQuoteLeft,
  faSailboat,
  faSignInAlt,
  faTruckLoading,
  faTruckPickup,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Search from "./Search";
import UserMenu from "./UserMenu";

const Sidebar = () => {
  const { logout, currentUser } = useUser();
  const { sidebarWidth, setSidebarWidth, sidebarHidden } = useSidebar();
  const { dashboardText, pageInfo } = useNavbar();
  const logoUrl = useAppLogo();
  const { appName } = useBranding();
  const sidebarRef = useRef(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [sidebarLinks, setSidebarLinks] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleResize = () => {
      if (sidebarHidden) {
        setIsCollapsed(true);
      } else {
        setIsCollapsed(window.innerWidth < 1150);
      }
    };

    handleResize();

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [location, sidebarHidden]);

  useEffect(() => {
    if (sidebarRef.current) {
      setSidebarWidth(sidebarRef.current.offsetWidth);
    }
  }, [isCollapsed, sidebarHidden, sidebarLinks]);

  useEffect(() => {
    const fetchLinks = async () => {
      const response = await fetchData({}, `core/sidebar_link`);
      if (response?.data) {
        const dataList = Array.isArray(response.data)
          ? response.data
          : response.data?.data || [];
        setSidebarLinks(dataList);
      }
    };
    fetchLinks();
  }, []);

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
  };

  const createPath = (path) => {
    if (!path) return "/";
    const cleanPath = path.replace(/^\/+/, "");
    return cleanPath ? `/${cleanPath}` : "/";
  };

  return (
    <>
      <aside
        className={`${
          !sidebarHidden ? "block" : "hidden"
        } pt-2 md:pt-0 md:mt-0 relative z-10 flex h-full min-h-0 flex-col overflow-visible group`}
        ref={sidebarRef}
        style={{ width: isCollapsed ? "76px" : "260px" }}
      >
        <div className="h-full min-h-0 ease-nav-brand flex flex-col border-0 p-1 antialiased left-0 bg-white w-full border-r border-slate-100 shadow-[6px_0_24px_-16px_rgba(15,23,42,0.15)] relative overflow-visible">
          <button
            onClick={toggleSidebar}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="absolute -right-3 top-1/2 -translate-y-1/2 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 text-white shadow-md shadow-purple-500/30 ring-2 ring-white opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-110"
          >
            <FontAwesomeIcon
              icon={faAngleDoubleRight}
              className={`text-[10px] transition-transform duration-300 ${
                isCollapsed ? "" : "rotate-180"
              }`}
            />
          </button>

          <div className="flex flex-col items-center p-2 gap-y-3 shrink-0 w-full">
            <Link to="/" className="flex items-center justify-center w-full">
              <img
                src={logoUrl}
                alt={appName ? `${appName} logo` : "App logo"}
                className={`h-10 w-auto p-1 cursor-pointer transition-all ${
                  isCollapsed ? "max-w-[40px]" : ""
                }`}
              />
            </Link>
          </div>

          {!isCollapsed && (pageInfo?.text || pageInfo?.link) && (
            <div className="w-full px-4 pb-2">
              <Link to={createPath(pageInfo?.link)}>
                <span className="font-bold text-lg text-slate-800 tracking-tight transition-all duration-200 ease-nav-brand">
                  {pageInfo?.text || "Home"}
                </span>
              </Link>
            </div>
          )}

          <hr className="h-px mt-0 bg-transparent bg-gradient-to-r from-transparent via-purple-200/70 to-transparent shrink-0 w-full" />

          <div className="flex min-h-0 flex-grow flex-col overflow-hidden pr-2 w-full">
            <div className="overflow-y-auto overflow-x-hidden flex-grow min-h-0 scrollbar scrollbar-thin scrollbar-thumb-purple-100 scrollbar-track-transparent mb-4 w-full">
              <div className="flex flex-col w-full items-center overflow-visible">
                <div className="px-2 my-2 w-full">
                  <Search isCollapsed={isCollapsed} />
                </div>

                <ul className="flex flex-col w-full items-center">
                  <SidebarList
                    icon={faDashboard}
                    text={isCollapsed ? "" : "Home"}
                    link="/"
                    active={
                      dashboardText === "Home" ||
                      dashboardText === "Dashboard" ||
                      dashboardText === ""
                    }
                  />
                </ul>

                {!isCollapsed && (
                  <div className="w-full px-4 mt-4 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-purple-300">
                      Operations
                    </span>
                  </div>
                )}
                <hr className="h-px my-2 bg-transparent bg-gradient-to-r from-transparent via-slate-200 to-transparent w-full" />

                <ul className="flex flex-col w-full items-center overflow-visible">
                  <SidebarList
                    icon={faCommentDots}
                    text={isCollapsed ? "" : "Communication"}
                    link="/comm-center"
                    active={dashboardText === "Communication"}
                  />
                  <SidebarList
                    icon={faCartShopping}
                    text={isCollapsed ? "" : "Crossborder Item"}
                    link="/crossborder-item"
                    permission="view_item"
                    active={dashboardText === "Crossborder Item"}
                  />
                  <SidebarList
                    icon={faTruckLoading}
                    text={isCollapsed ? "" : "Crossborder"}
                    link="/crossborder"
                    permission="view_crossborder"
                    active={dashboardText === "Crossborder"}
                  />
                  <SidebarList
                    icon={faPerson}
                    text={isCollapsed ? "" : "Customer"}
                    link="/customer"
                    permission="view_customer"
                    active={dashboardText === "Customer"}
                  />
                  <SidebarList
                    icon={faSailboat}
                    text={isCollapsed ? "" : "Crossborder Supplier"}
                    link="/crossborder-supplier"
                    permission="view_supplier"
                    active={dashboardText === "Crossborder Supplier"}
                  />
                  <SidebarList
                    icon={faFileInvoice}
                    text={isCollapsed ? "" : "Sales Invoice"}
                    link="/sales-invoice"
                    permission="view_invoice"
                    active={dashboardText === "Sales Invoice"}
                  />
                  <SidebarList
                    icon={faFileInvoice}
                    text={isCollapsed ? "" : "Sales Order"}
                    link="/sales-order"
                    permission="view_invoice"
                    active={dashboardText === "Sales Order"}
                  />
                  <SidebarList
                    icon={faQuoteLeft}
                    text={isCollapsed ? "" : "Quotation"}
                    link="/quotation"
                    permission="view_invoice"
                    active={dashboardText === "Quotation"}
                  />
                  <SidebarList
                    icon={faMoneyBillTransfer}
                    text={isCollapsed ? "" : "Payment Entry"}
                    link="/payment-entry"
                    permission="view_payment"
                    active={dashboardText === "Payment Entry"}
                  />
                  <SidebarList
                    icon={faTruckPickup}
                    text={isCollapsed ? "" : "Delivery Note"}
                    link="/delivery-note"
                    permission="view_dispatch"
                    active={dashboardText === "Delivery Note"}
                  />

                  {sidebarLinks.map((link) => (
                    <SidebarList
                      key={link?.id}
                      icon={link?.icon}
                      text={isCollapsed ? "" : link?.label}
                      link={createPath(link?.url)}
                    />
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-auto shrink-0 pb-4 w-full px-2 overflow-visible">
              {currentUser ? (
                <UserMenu
                  isCollapsed={isCollapsed}
                  onLogoutClick={() => setIsModalOpen(true)}
                />
              ) : (
                <ul className="w-full">
                  <SidebarList
                    icon={faSignInAlt}
                    text={isCollapsed ? "" : "Login"}
                    link="/login"
                  />
                </ul>
              )}
            </div>
          </div>
        </div>
      </aside>

      <LogoutModal
        isOpen={isModalOpen}
        onRequestClose={() => setIsModalOpen(false)}
        onConfirm={logout}
      />
    </>
  );
};

export default Sidebar;
