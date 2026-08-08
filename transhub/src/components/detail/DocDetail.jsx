import DocHeader from "@/components/common/header/DocHeader";
import ConfirmationModal from "@/components/common/modal/ConfirmationModal";
import DocEditFields from "@/components/detail/DocEditFields";
import DocFooter from "@/components/detail/DocFooter";
import DocSettings from "@/components/detail/DocSettings";
import DocForm from "@/components/new/DocForm";
import { useData } from "@/contexts/DataContext";
import useKeySave from "@/hooks/useKeySave";
import {
  faCog,
  faEnvelope,
  faFileEdit,
  faInfoCircle,
  faPlus,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import {
  useFrappeDeleteDoc,
  useFrappeGetCall,
  useFrappePostCall,
} from "frappe-react-sdk";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";

const DocDetail = ({ config, saveSettings }) => {
  const { data, setData } = useData();
  const navigate = useNavigate();
  const { slug, id } = useParams();
  const currentDoctype = config?.doctype || slug;

  const [selectedTab, setSelectedTab] = useState("Details");
  const [isEditing, setIsEditing] = useState(false);
  const formRef = useRef(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const {
    data: docData,
    error: fetchError,
    mutate: refetchDoc,
  } = useFrappeGetCall(
    "frappe.client.get",
    {
      doctype: currentDoctype,
      name: id,
    },
    currentDoctype && id ? `doc-detail-${currentDoctype}-${id}` : null,
  );

  const { call: updateDoc } = useFrappePostCall("frappe.client.save");
  const { deleteDoc } = useFrappeDeleteDoc();

  useEffect(() => {
    if (fetchError) {
      // toast.error(`Failed to fetch data: ${fetchError.message || fetchError}`);
      return;
    }

    if (docData?.message) {
      setData(docData.message);
    }
  }, [docData, fetchError, setData]);

  useEffect(() => {
    if (currentDoctype && id) {
      refetchDoc();
    }
  }, [isEditing, currentDoctype, id]);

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
            doctype: currentDoctype,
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
      await deleteDoc(currentDoctype, id);
      toast.success("Document deleted successfully!");
      navigate(`/app/${currentDoctype.toLowerCase().replace(/\s+/g, "-")}`);
    } catch (error) {
      toast.error(`Failed to delete document: ${error.message || error}`);
    }
  };

  const tabs = [
    { name: "Details", icon: faInfoCircle, label: "Details" },
    ...(currentDoctype === "DocType"
      ? [{ name: "Fields", icon: faFileEdit, label: "Fields" }]
      : []),
    { name: "Messages", icon: faEnvelope, label: "Messages" },
    { name: "Settings", icon: faCog, label: "Settings" },
  ];

  const buttons = [
    {
      type: "primary",
      text: "New Entry",
      action: "handleNew",
      icon: faPlus,
      group: "Common",
    },
    {
      type: "primary",
      text: "Delete",
      action: handleDelete,
      icon: faTrash,
      group: "Common",
    },
  ];

  return (
    <div className="mx-2 -mt-24">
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
        isEditing={true}
        id={id}
        buttons={buttons}
        handleDelete={handleDelete}
        handleEditClick={handleEditClick}
        handleSaveClick={handleSaveClick}
        handleTabClick={handleTabClick}
      />
      {selectedTab === "Details" ? (
        <DocForm
          ref={formRef}
          config={config}
          initialData={data}
          onSubmit={handleFormSubmitSuccess}
          type="detail"
        />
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

export default DocDetail;
