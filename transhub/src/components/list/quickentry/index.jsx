import CustomButton from "@/components/common/buttons/Custom";
import PrimaryButton from "@/components/common/buttons/Primary";
import SecondaryButton from "@/components/common/buttons/Secondary";
import Modal from "@/components/common/modal/Modal";
import { generateTabList } from "@/components/studio/doctype/utils/generateTabList ";
import { getFieldsForTab } from "@/components/studio/doctype/utils/getFieldsForTab";
import { useData } from "@/contexts/DataContext";
import { toUnderscoreLowercase } from "@/utils/textConvert";
import { useFrappePostCall } from "frappe-react-sdk";
import { Suspense, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import QuickEntryModalSection from "./Section";

const QuickEntryModal = ({
  configData,
  doc,
  initialData = {},
  onClose,
  isOpen,
  onSave,
  redirect = true,
  redirectUrl,
}) => {
  const [editedRowData, setEditedRowData] = useState(initialData);
  const [tabs, setTabs] = useState([]);
  const [tabFields, setTabFields] = useState([]);
  const [selectedTab, setSelectedTab] = useState([]);
  const { slug } = useParams();
  const navigate = useNavigate();
  const { setLoading } = useData();

  const { call: createDoc } = useFrappePostCall("frappe.client.insert");

  useEffect(() => {
    const fetchTabs = async () => {
      const uniqueTabs = generateTabList(configData) || [];
      setTabs(uniqueTabs);

      if (uniqueTabs.length > 0) {
        setSelectedTab(uniqueTabs[0]);
      }
    };
    fetchTabs();
  }, [configData]);

  useEffect(() => {
    const fetchFields = async () => {
      const sectionFields = getFieldsForTab(configData, selectedTab);
      setTabFields(sectionFields);
    };
    fetchFields();
  }, [selectedTab, configData]);

  const handleInputChange = (key, value) => {
    const updatedRow = { ...editedRowData };
    updatedRow[key] = value;
    setEditedRowData(updatedRow);
  };

  const handleSave = async () => {
    if (onSave) {
      onSave(editedRowData);
    }
    const response = await saveData(editedRowData);
    onClose(response);
  };

  const fullEdit = () => {
    window.open(`/app/${toUnderscoreLowercase(doc)}/new`, "_blank");
  };

  const saveData = async (form) => {
    try {
      setLoading(true);

      const response = await createDoc({
        doc: {
          doctype: doc,
          ...form,
        },
      });

      if (response?.message) {
        const docid = response.message.name;
        if (redirect) {
          navigate(
            redirectUrl || `/app/${toUnderscoreLowercase(doc)}/${docid}`,
          );
        } else {
          return response.message;
        }
      }
    } catch (error) {
      console.error("Error submitting form:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="-mt-2">
      <Modal isOpen={isOpen} onClose={onClose} position={"top"}>
        <div className="h-full px-2 py-2 w-[70vw]">
          <div className="relative flex items-center px-2 pt-2 text-white rounded-t-xl">
            <ul className="flex pt-2 gap-x-6 list-none bg-transparent">
              <Suspense fallback={<div>Loading Tabs...</div>}>
                {tabs.map((tab) => (
                  <div key={tab.fieldname}>
                    <a
                      onClick={(e) => setSelectedTab(tab)}
                      className={`flex items-center font-medium text-base ${
                        selectedTab.fieldname === tab.fieldname
                          ? "border-b-[1px] border-slate-800  text-purple-700"
                          : "text-slate-900"
                      }`}
                    >
                      {tab.label}
                    </a>
                  </div>
                ))}
              </Suspense>
            </ul>
          </div>

          <Suspense fallback={<div>Loading Sections...</div>}>
            {tabFields?.map((section, index) => (
              <QuickEntryModalSection
                key={index}
                section={section}
                form={editedRowData}
                handleInputChange={handleInputChange}
              />
            ))}
          </Suspense>

          <div className="flex justify-between items-center space-x-4 mt-4">
            <CustomButton
              onClick={onClose}
              text={"Cancel"}
              className={"text-sm px-4 py-2"}
            />
            <div className="flex flex-row space-x-4">
              <PrimaryButton
                onClick={fullEdit}
                text={"Edit Full Form"}
                className={"text-sm px-4 py-2"}
              />
              <SecondaryButton
                onClick={handleSave}
                text={"Save"}
                className={"text-sm px-4 py-2"}
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default QuickEntryModal;
