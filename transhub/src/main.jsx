import { FrappeProvider } from "frappe-react-sdk";
import React from "react";
import ReactDOM from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { BrowserRouter } from "react-router-dom";
import AppRouter from "./AppRouter";
import "./index.css";

const getSiteName = () => {
  if (window.frappe?.boot?.versions?.frappe?.startsWith("14")) {
    return import.meta.env.VITE_SITE_NAME;
  }

  return window.frappe?.boot?.sitename || import.meta.env.VITE_SITE_NAME;
};

const getFrappeUrl = () => {
  return import.meta.env.VITE_FRAPPE_PATH || window.location.origin;
};

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Failed to find the root element");
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter basename="/transhub">
        <FrappeProvider
          url={getFrappeUrl()}
          siteName={getSiteName()}
          enableSocket={false}
        >
          <AppRouter />
        </FrappeProvider>
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>,
);
