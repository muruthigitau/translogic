import { updateConfig } from "@/components/studio/doctype/updateConfig";
import { isEqual } from "lodash";
import { createContext, useContext, useEffect, useState } from "react";

const ConfigContext = createContext();

export const ConfigProvider = ({
  initialConfig,
  initialAppData,
  children,
  documentData,
}) => {
  const [localConfig, setLocalConfig] = useState(initialConfig);
  const [localAppData, setLocalAppData] = useState(initialAppData);
  const [selectedItem, setSelectedItem] = useState(null);
  const [doctypeMeta, setDoctypeMeta] = useState(null);
  const [configData, setConfigData] = useState(null);
  const [settings, setSettings] = useState({});
  const [selectedTab, setSelectedTab] = useState(null);
  const [hoveredItem, setHoveredItem] = useState({});
  const [app, setApp] = useState(documentData?.app || "");
  const [module, setModule] = useState(documentData?.module || "");
  const [doctype, setDoctype] = useState(documentData?.doctype || "");

  useEffect(() => {
    const structuredFields = updateConfig(initialConfig);
    if (!isEqual(initialConfig, structuredFields)) {
      setLocalConfig(initialConfig);
    }
  }, [initialConfig]);

  return (
    <ConfigContext.Provider
      value={{
        config: initialConfig,
        localConfig,
        setLocalConfig,
        selectedItem,
        setSelectedItem,
        settings,
        setSettings,
        selectedTab,
        setSelectedTab,
        hoveredItem,
        setHoveredItem,
        app,
        module,
        doctype,
        setApp,
        setModule,
        setDoctype,
        localAppData,
        setLocalAppData,
        doctypeMeta,
        setDoctypeMeta,
        configData,
        setConfigData,
      }}
    >
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = () => useContext(ConfigContext);
