import { generateTabList } from "@/components/studio/doctype/utils/generateTabList ";
import { getFieldsForTab } from "@/components/studio/doctype/utils/getFieldsForTab";
import { useConfig } from "@/contexts/ConfigContext";
import { useData } from "@/contexts/DataContext";
import { lazy, Suspense, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import ConnectionDashboard from "./ConnectionDashboard";
import DocumentActivity from "./DocumentActivity";
import RightSidebar from "./RightSidebar";
import Tab from "./Tab";

const Section = lazy(() => import("./section"));

const DetailForm = ({ reloadData }) => {
  const [tabs, setTabs] = useState([]);
  const [selectedTab, setSelectedTab] = useState(null);
  const [tabFields, setTabFields] = useState([]);

  const { configData } = useConfig();
  const { notifications } = useData();
  const { id } = useParams();

  const isNew = id === "new";

  useEffect(() => {
    if (!configData?.fields) return;

    const uniqueTabs = generateTabList(configData);
    setTabs(uniqueTabs);

    const hash = window.location.hash.replace("#", "");

    if (hash && uniqueTabs.length > 0) {
      const matchedTab = uniqueTabs.find(
        (t) => (t.fieldname || t.label?.toLowerCase()) === hash,
      );
      if (matchedTab) {
        setSelectedTab(matchedTab);
      } else {
        const fallbackTab = uniqueTabs[0];
        setSelectedTab(fallbackTab);
        window.location.hash =
          fallbackTab.fieldname || fallbackTab.label?.toLowerCase() || "";
      }
    } else if (uniqueTabs.length > 0) {
      const fallbackTab = uniqueTabs[0];
      setSelectedTab(fallbackTab);
      window.location.hash =
        fallbackTab.fieldname || fallbackTab.label?.toLowerCase() || "";
    }
  }, [configData]);

  useEffect(() => {
    if (!configData?.fields || !selectedTab) return;

    const groupedSections = getFieldsForTab(configData, selectedTab);
    setTabFields(groupedSections);
  }, [selectedTab, configData]);

  const handleTabClick = (tab) => {
    setSelectedTab(tab);
    window.location.hash = tab.fieldname || tab.label?.toLowerCase() || "";
  };

  if (!configData) {
    return <div className="p-4 text-center"></div>;
  }

  const isDashboardTab = selectedTab?.show_dashboard === 1;

  return (
    <div className="w-full h-full flex flex-col">
      <div className="flex-shrink-0">
        <div className="relative flex items-center justify-between overflow-x-auto px-2 pt-2 bg-gradient-to-tl from-purple-100 to-pink-100 text-white rounded-t-xl md:px-4 no-scrollbar">
          <ul className="flex gap-x-4 pt-2 list-none bg-transparent md:gap-x-6">
            <Suspense fallback={<div></div>}>
              {tabs.map((tab, index) => (
                <li key={tab.fieldname || index} className="cursor-pointer">
                  <Tab
                    tab={tab}
                    isActive={selectedTab?.fieldname === tab.fieldname}
                    onTabSelect={handleTabClick}
                  />
                </li>
              ))}
            </Suspense>
          </ul>
        </div>
      </div>

      <div className="flex-1 min-h-0 px-2 py-4">
        <div className="flex flex-col md:flex-row h-full gap-4">
          <div className="flex-1 min-w-0 h-full overflow-y-auto custom-scrollbar flex flex-col justify-between">
            <div>
              <Suspense fallback={<div></div>}>
                {tabFields?.map((section, index) => (
                  <div key={section.fieldname || index}>
                    <Section section={section} />
                  </div>
                ))}
              </Suspense>
              {isDashboardTab && !isNew && (
                <ConnectionDashboard notifications={notifications} />
              )}
            </div>

            {!isNew && <DocumentActivity reloadData={reloadData} />}
          </div>

          {!isNew && (
            <div className="flex-shrink-0 h-full">
              <RightSidebar reloadData={reloadData} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DetailForm;
