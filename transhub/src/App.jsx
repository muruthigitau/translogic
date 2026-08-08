import DynamicHead from "@/components/common/DynamicHead";
import Footer from "@/components/common/Footer";
import Loader from "@/components/common/Loader";
import ContextConfirmationModal from "@/components/common/modal/ContextModal";
import Sidebar from "@/components/common/sidebar/Sidebar";
import AppProviders from "@/contexts/AppProviders";
import useKeyEvents from "@/hooks/useKeyEvents";
import "@fortawesome/fontawesome-free/css/all.min.css";
import { FrappeProvider } from "frappe-react-sdk";
import { Toaster } from "react-hot-toast";
import Modal from "react-modal";
import { Outlet, useLocation } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./App.css";
import { UserProvider } from "./contexts/UserProvider";

Modal.setAppElement("#root");

function App() {
  const location = useLocation();
  useKeyEvents();

  const authRoutes = [
    "/login",
    "/register",
    "/pending-approval",
    "/set-password",
  ];
  const isAuthPage = authRoutes.includes(location.pathname);

  return (
    <div className="App min-h-screen w-full bg-gray-50 flex flex-col">
      <FrappeProvider enableSocket={false}>
        <UserProvider>
          <AppProviders>
            <DynamicHead />

            <div className="m-0 font-sans text-base antialiased font-normal font-lato text-slate-500 flex-grow flex w-full min-h-0">
              <ToastContainer />

              <main className="flex w-full flex-grow min-w-0 relative">
                {!isAuthPage && (
                  <div className="min-h-full flex-shrink-0 z-20 bg-white">
                    <Sidebar />
                  </div>
                )}

                <div className="flex-grow flex flex-col min-w-0 min-h-full relative">
                  {!isAuthPage && <div className="pt-1 md:pt-14" />}

                  <div className="flex-grow w-full min-w-0">
                    <Outlet />
                  </div>

                  {!isAuthPage && (
                    <div className="mt-auto w-full flex-shrink-0">
                      <Footer />
                    </div>
                  )}
                </div>
              </main>

              <Loader />
              <ContextConfirmationModal />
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
