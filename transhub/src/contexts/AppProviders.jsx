import { CompanyProvider } from "./CompanyContext";
import { DataProvider } from "./DataContext";
import { ModalProvider } from "./ModalContext";
import { NavbarProvider } from "./NavbarContext";
import { SidebarProvider } from "./SidebarContext";
import { ToastProvider } from "./ToastContext";

import { ConfigProvider } from "@/contexts/ConfigContext";

const AppProviders = ({ children }) => {
  return (
    <ToastProvider>
      <SidebarProvider>
        <NavbarProvider>
          <CompanyProvider>
            <DataProvider>
              <ModalProvider>
                <ConfigProvider
                  initialConfig={{ fields: [], name: "" }}
                  initialAppData={{}}
                >
                  {children}
                </ConfigProvider>
              </ModalProvider>
            </DataProvider>
          </CompanyProvider>
        </NavbarProvider>
      </SidebarProvider>
    </ToastProvider>
  );
};
export default AppProviders;
