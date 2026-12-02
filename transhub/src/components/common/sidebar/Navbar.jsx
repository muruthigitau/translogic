import LogoutModal from "@/components/common/LogoutModal";
import SidebarList from "@/components/common/sidebar/List";
import { useNavbar } from "@/contexts/NavbarContext";
import { useSidebar } from "@/contexts/SidebarContext";
import useAppLogo from "@/hooks/useAppLogo";
import useBranding from "@/hooks/useBranding";
import { fetchData } from "@/utils/Api";
import {
  faAngleDoubleRight,
  faArrowLeft,
  faBars,
  faBell,
  faCar,
  faCartShopping,
  faDashboard,
  faDriversLicense,
  faFileInvoice,
  faMoneyBillTransfer,
  faPerson,
  faQuoteLeft,
  faSailboat,
  faSignInAlt,
  faSignOutAlt,
  faTruckLoading,
  faTruckPickup,
  faUserCheck,
  faUserCircle,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useFrappeAuth } from "frappe-react-sdk";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import RemindersIcon from "./RemindersIcon";
import Search from "./Search";

const Sidebar = () => {
  const navigate = useNavigate();
  const { logout, currentUser } = useFrappeAuth();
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
        if (sidebarRef.current) {
          setIsCollapsed(window.innerWidth < 1150);
        }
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
  }, [isCollapsed, sidebarHidden]);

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

  const handleLogout = async () => {
    try {
      await logout();
      window.location.href = "/login";
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <>
      <aside
        className={`${
          !sidebarHidden ? "" : "hidden"
        } -mt-[8vh] pt-2 md:pt-0 md:mt-0 w-fit relative z-10 flex flex-col`}
        ref={sidebarRef}
      >
        <div
          className={`w-fit h-[110vh] md:max-h-[92vh] overflow-y-auto overflow-x-hidden ease-nav-brand block flex-wrap flex-grow items-center justify-between border-0 p-1 antialiased left-0 bg-white ${
            isCollapsed ? "px-2" : "fixed md:relative"
          }`}
        >
          <div className="flex flex-col items-center p-2 gap-y-4">
            <Link to="/">
              <img
                src={logoUrl}
                alt={appName ? `${appName} logo` : "App logo"}
                className={`h-10 w-auto p-1 cursor-pointer transition-all ${
                  isCollapsed ? "max-w-[40px]" : ""
                }`}
              />
            </Link>

            <div className="w-full px-2">
              <Search isCollapsed={isCollapsed} />
            </div>

            <div
              className="flex items-center cursor-pointer text-sm font-semibold text-gray-800 hover:text-purple-600 transition-all ease-nav-brand"
              onClick={() => navigate(-1)}
            >
              <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
              {!isCollapsed && <span>Back</span>}
            </div>

            <ul className="flex flex-row items-center justify-center gap-x-4 border-t border-b border-gray-100 py-2 w-full">
              {currentUser ? (
                <>
                  <li>
                    <RemindersIcon />
                  </li>
                  <li>
                    <Link to="/profile">
                      <div className="flex items-center text-sm font-semibold cursor-pointer hover:text-yellow-400 transition duration-300 ease-in-out transform hover:scale-115 text-gray-800">
                        <FontAwesomeIcon
                          icon={faUserCircle}
                          className="text-green-600 text-xl"
                        />
                      </div>
                    </Link>
                  </li>
                  <li>
                    <div
                      className="flex items-center text-sm font-semibold cursor-pointer hover:text-yellow-400 transition duration-300 ease-in-out transform hover:scale-115 text-gray-800"
                      onClick={() => setIsModalOpen(true)}
                    >
                      <FontAwesomeIcon
                        icon={faSignOutAlt}
                        className="text-green-600 text-xl"
                      />
                    </div>
                  </li>
                </>
              ) : (
                <li>
                  <Link to="/login">
                    <div className="flex items-center text-sm font-semibold text-gray-800 cursor-pointer">
                      <FontAwesomeIcon icon={faSignInAlt} className="mr-2" />
                      {!isCollapsed && <span>Login</span>}
                    </div>
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div
            className={`h-fit flex items-center justify-between ${
              isCollapsed ? "px-0 justify-center" : "px-4"
            }`}
          >
            <button
              onClick={toggleSidebar}
              className="group text-sm md:text-xl flex py-2"
            >
              <FontAwesomeIcon
                icon={faBars}
                className="transition-all duration-300 ease-in-out group-hover:hidden"
              />
              <FontAwesomeIcon
                icon={faAngleDoubleRight}
                className="transition-all duration-300 ease-in-out hidden group-hover:block"
              />
            </button>
            {!isCollapsed && (
              <div className="block py-2 m-0 text-sm flex flex-col whitespace-nowrap justify-center items-center text-slate-700">
                <Link to={createPath(pageInfo?.link)}>
                  <span className="ml-4 mr-2 font-semibold text-xl transition-all duration-200 ease-nav-brand">
                    {pageInfo?.text || "Home"}
                  </span>
                </Link>
              </div>
            )}
          </div>

          <hr className="h-px mt-0 bg-transparent bg-gradient-to-r from-transparent via-black/40 to-transparent" />

          <div className="items-center block w-auto h-fit grow basis-full scrollbar scrollbar-thin scrollbar-thumb-slate-50 scrollbar-track-slate-100 pr-2">
            <ul className="flex flex-col mb-4">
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
              <SidebarList
                icon={faCartShopping}
                text={isCollapsed ? "" : "Item"}
                link="/item"
                permission="view_item"
                active={dashboardText === "Item"}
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
                text={isCollapsed ? "" : "Supplier"}
                link="/supplier"
                permission="view_supplier"
                active={dashboardText === "Supplier"}
              />
              <SidebarList
                icon={faFileInvoice}
                text={isCollapsed ? "" : "Invoice"}
                link="/invoice?type=Invoice"
                permission="view_invoice"
                active={dashboardText === "Invoice"}
              />
              <SidebarList
                icon={faFileInvoice}
                text={isCollapsed ? "" : "Add Invoice"}
                link="/invoice/new"
                permission="view_invoice"
                active={dashboardText === "Add Invoice"}
              />
              <SidebarList
                icon={faQuoteLeft}
                text={isCollapsed ? "" : "Quote"}
                link="/invoice?type=Quote"
                permission="view_invoice"
                active={dashboardText === "Quote"}
              />
              <SidebarList
                icon={faMoneyBillTransfer}
                text={isCollapsed ? "" : "Payment"}
                link="/payment"
                permission="view_payment"
                active={dashboardText === "Payment"}
              />
              <SidebarList
                icon={faMoneyBillTransfer}
                text={isCollapsed ? "" : "Paymentdetails"}
                link="/paymentdetails"
                permission="view_paymentdetails"
                active={dashboardText === "Paymentdetails"}
              />
              <SidebarList
                icon={faTruckPickup}
                text={isCollapsed ? "" : "Dispatch"}
                link="/dispatch"
                permission="view_dispatch"
                active={dashboardText === "Dispatch"}
              />
              <SidebarList
                icon={faDriversLicense}
                text={isCollapsed ? "" : "Driver"}
                link="/driver"
                permission="view_driver"
                active={dashboardText === "Driver"}
              />
              <SidebarList
                icon={faUserCheck}
                text={isCollapsed ? "" : "Employee"}
                link="/employee"
                permission="view_employee"
                active={dashboardText === "Employee"}
              />
              <SidebarList
                icon={faCar}
                text={isCollapsed ? "" : "Vehicle"}
                link="/vehicle"
                permission="view_vehicle"
                active={dashboardText === "Vehicle"}
              />
              <SidebarList
                icon={faBell}
                text={isCollapsed ? "" : "Reminder"}
                link="/reminder"
                permission="view_reminder"
                active={dashboardText === "Reminder"}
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
      </aside>

      <LogoutModal
        isOpen={isModalOpen}
        onRequestClose={() => setIsModalOpen(false)}
        onConfirm={handleLogout}
      />
    </>
  );
};

export default Sidebar;
