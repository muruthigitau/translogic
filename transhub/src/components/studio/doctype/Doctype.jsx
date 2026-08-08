import DocHeader from "@/components/common/header/DocHeader";
import ConfirmationModal from "@/components/common/modal/ConfirmationModal";
import DocEditFields from "@/components/detail/DocEditFields";
import DocFooter from "@/components/detail/DocFooter";
import DocSettings from "@/components/detail/DocSettings";
import { useData } from "@/contexts/DataContext";
import useKeySave from "@/hooks/useKeySave";
import {
  faCog,
  faEnvelope,
  faFileEdit,
  faInfoCircle,
} from "@fortawesome/free-solid-svg-icons";
import {
  useFrappeDeleteDoc,
  useFrappeGetCall,
  useFrappePostCall,
} from "frappe-react-sdk";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import DoctypeFields from "./DoctypeFields";

const DoctypeStudio = ({ config, saveSettings }) => {
  const { data, setData } = useData();
  const navigate = useNavigate();
  const { slug } = useParams();
  const [selectedTab, setSelectedTab] = useState("Details");
  const [isEditing, setIsEditing] = useState(false);
  const formRef = useRef(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const id = slug;

  const {
    data: doctypeData,
    error: fetchError,
    mutate: refetchDoctype,
  } = useFrappeGetCall(
    "frappe.client.get",
    {
      doctype: "DocType",
      name: id,
    },
    id ? `doctype-studio-${id}` : null,
  );

  const { call: updateDoc } = useFrappePostCall("frappe.client.save");
  const { deleteDoc } = useFrappeDeleteDoc();

  useEffect(() => {
    if (fetchError) {
      // toast.error(`Failed to fetch data: ${fetchError.message || fetchError}`);
      return;
    }

    if (doctypeData?.message) {
      setData(doctypeData.message);
    }
  }, [doctypeData, fetchError, setData]);

  useEffect(() => {
    if (id) {
      refetchDoctype();
    }
  }, [isEditing, id]);

  const handleTabClick = (tabName) => {
    setSelectedTab(tabName);
  };

  const handleEditClick = () => {
    setIsEditing((prev) => !prev);
  };

  const handleSaveClick = () => {
    if (formRef.current) {
      formRef.current.submit();
    }
  };

  useKeySave(handleSaveClick);

  const handleUpdate = async (formData) => {
    try {
      const changedFields = getChangedFields(formData);
      if (Object.keys(changedFields).length) {
        const response = await updateDoc({
          doc: {
            doctype: "DocType",
            name: id,
            ...changedFields,
          },
        });
        if (response?.message) {
          toast.success("Document updated successfully!");
          setData(response.message);
          setIsEditing(false);
        }
      }
    } catch (error) {
      toast.error(`Failed to update document: ${error.message || error}`);
    }
  };

  const getChangedFields = (formData) => {
    const changedFields = {};
    Object.keys(formData).forEach((key) => {
      if (data[key] !== formData[key]) {
        changedFields[key] = formData[key];
      }
    });
    return changedFields;
  };

  const handleFormSubmitSuccess = (formData) => {
    handleSaveClick();
    handleUpdate(formData);
  };

  const handleDelete = async () => {
    setIsModalOpen(true);
  };

  const confirmDelete = async () => {
    setIsModalOpen(false);
    try {
      await deleteDoc("DocType", id);
      toast.success("Document deleted successfully!");
      navigate(-1);
    } catch (error) {
      toast.error(`Failed to delete document: ${error.message || error}`);
    }
  };

  const tabs = [
    { name: "Details", icon: faInfoCircle, label: "Details" },
    { name: "Fields", icon: faFileEdit, label: "Fields" },
    { name: "Messages", icon: faEnvelope, label: "Messages" },
    { name: "Settings", icon: faCog, label: "Settings" },
  ];

  return (
    <div className="mx-4 -mt-28">
      <ConfirmationModal
        isOpen={isModalOpen}
        onRequestClose={() => setIsModalOpen(false)}
        onConfirm={confirmDelete}
      />
      <DocHeader
        data={data}
        tabs={tabs}
        config={config}
        selectedTab={selectedTab}
        isEditing={isEditing}
        id={id}
        handleDelete={handleDelete}
        handleEditClick={handleEditClick}
        handleSaveClick={handleSaveClick}
        handleTabClick={handleTabClick}
      />
      {selectedTab === "Details" ? (
        <DoctypeFields config={config} data={data} />
      ) : selectedTab === "Fields" ? (
        <DocEditFields config={config} data={data} />
      ) : selectedTab === "Settings" ? (
        <DocSettings
          config={config}
          data={data}
          setting={config?.setting}
          saveSettings={saveSettings}
        />
      ) : null}
      <DocFooter data={data} />
    </div>
  );
};

export default DoctypeStudio;
