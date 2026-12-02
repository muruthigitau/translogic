import { useFrappeGetCall } from "frappe-react-sdk";

const DEFAULT_LOGO = "/assets/translogic/transhub/img/logos/logo.png";

export const getLogoUrl = () => {
  if (typeof window !== "undefined") {
    if (window.app_logo) return window.app_logo;
    if (window.frappe?.boot?.app_logo_url) {
      return window.frappe.boot.app_logo_url;
    }
  }
  return DEFAULT_LOGO;
};

export const useAppLogo = (fallbackLogo = DEFAULT_LOGO) => {
  const { data } = useFrappeGetCall(
    "translogic.api.home.get_website_settings",
    {},
    "website-settings"
  );

  const websiteSettings = data?.message || data;
  const appLogo = websiteSettings?.app_logo;

  return appLogo || getLogoUrl() || fallbackLogo;
};

export default useAppLogo;