import { useFrappeGetDoc } from "frappe-react-sdk";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

const DataContext = createContext();

export const DataProvider = ({ children }) => {
  const [notifications, setNotifications] = useState(0);
  const [data, setData] = useState({});
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const [doc, setDoc] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);

  const location = useLocation();
  const prevPathnameRef = useRef(location.pathname);

  const { data: websiteSettings } = useFrappeGetDoc(
    "Website Settings",
    "Website Settings",
  );

  useEffect(() => {
    if (prevPathnameRef.current !== location.pathname) {
      if (!location.pathname.endsWith("/new")) {
        setData({});
        setForm({});
      }
      prevPathnameRef.current = location.pathname;
    }
  }, [location.pathname]);

  return (
    <DataContext.Provider
      value={{
        data,
        setData,
        form,
        setForm,
        loading,
        setLoading,
        notifications,
        setNotifications,
        doc,
        setDoc,
        websiteSettings,
        selectedItem,
        setSelectedItem,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => useContext(DataContext);
