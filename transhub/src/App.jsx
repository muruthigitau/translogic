import DynamicHead from "@/components/common/DynamicHead";
import Footer from "@/components/common/Footer";
import Loader from "@/components/common/Loader";
import ContextConfirmationModal from "@/components/common/modal/ContextModal";
import MessageDialogHost from "@/components/common/modal/MessageDialogHost";
import Sidebar from "@/components/common/sidebar/Sidebar";
import MobileLayout from "@/components/mobile/MobileLayout";
import AppProviders from "@/contexts/AppProviders";
import useIsMobile from "@/hooks/useIsMobile";
import useKeyEvents from "@/hooks/useKeyEvents";
import "@fortawesome/fontawesome-free/css/all.min.css";
import { FrappeProvider } from "frappe-react-sdk";
import { Toaster } from "react-hot-toast";
import Modal from "react-modal";
import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./App.css";
import { UserProvider } from "./contexts/UserProvider";

Modal.setAppElement("#root");

function App() {
  const location = useLocation();
  useKeyEvents();
  const isMobile = useIsMobile();
  const scrollRef = useRef(null);

  const authRoutes = [
    "/login",
    "/register",
    "/pending-approval",
    "/set-password",
  ];
  const isAuthPage = authRoutes.includes(location.pathname);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname]);

  return (
    <div className="App flex h-screen h-dvh w-full flex-col overflow-hidden bg-gray-50">
      <FrappeProvider enableSocket={false}>
        <UserProvider>
          <AppProviders>
            <DynamicHead />

            <div className="m-0 flex min-h-0 w-full flex-1 font-sans font-normal font-lato text-base text-slate-500 antialiased">
              <ToastContainer />

              <main className="relative flex min-h-0 w-full flex-1 overflow-hidden">
                {!isAuthPage && !isMobile && (
                  <div className="z-20 h-full flex-shrink-0 bg-white">
                    <Sidebar />
                  </div>
                )}

                {!isAuthPage && isMobile ? (
                  <MobileLayout>
                    <div
                      id="app-scroll"
                      ref={scrollRef}
                      className="mobile-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain"
                    >
                      <Outlet />
                    </div>
                  </MobileLayout>
                ) : (
                  <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                    <div
                      id="app-scroll"
                      ref={scrollRef}
                      className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden scroll-smooth"
                    >
                      <Outlet />
                    </div>

                    {!isAuthPage && (
                      <div className="w-full flex-shrink-0">
                        <Footer />
                      </div>
                    )}
                  </div>
                )}
              </main>

              <Loader />
              <ContextConfirmationModal />
              <MessageDialogHost />
            </div>

            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: "#fff",
                  color: "#011E41",
                  border: "1px solid #e5e7eb",
                  padding: "16px",
                  borderRadius: "8px",
                  boxShadow:
                    "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
                },
                success: {
                  iconTheme: {
                    primary: "#10b981",
                    secondary: "#fff",
                  },
                },
                error: {
                  iconTheme: {
                    primary: "#ef4444",
                    secondary: "#fff",
                  },
                },
              }}
            />
          </AppProviders>
        </UserProvider>
      </FrappeProvider>
    </div>
  );
}

export default App;
