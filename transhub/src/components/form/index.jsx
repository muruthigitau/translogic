import DocHeader from "@/components/common/header/DocHeader";
import ToastTemplates from "@/components/common/toast/ToastTemplates";
import SendEmail from "@/components/functions/communication/SendEmail";
import SendSms from "@/components/functions/communication/SendSms";
import { useConfig } from "@/contexts/ConfigContext";
import { useData } from "@/contexts/DataContext";
import { useModal } from "@/contexts/ModalContext";
import useKeyEvents from "@/hooks/useKeyEvents";
import { toUnderscoreLowercase } from "@/utils/textConvert";
import { useFrappeGetCall, useFrappePostCall } from "frappe-react-sdk";
import _ from "lodash";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import * as buttonActions from "./actions";
import { defaultButtons } from "./buttonConfig";
import DetailForm from "./DetailForm";
import { useWorkflow } from "./useWorkflow";

const DoctypeForm = ({ doctypeName }) => {
  const { form, setForm, setLoading, data, setData, setNotifications } =
    useData();
  const [isEditing, setIsEditing] = useState(false);
  const [smsModalOpen, setSmsModalOpen] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);

  const { setDoctypeMeta, setConfigData, configData } = useConfig();

  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();
  const { openModal } = useModal();
  const currentDoctype = doctypeName;

  const isNew = id === "new";
  const prevDocRef = useRef({ doctype: currentDoctype, id });

  const { data: docTypeMeta, error: metaError } = useFrappeGetCall(
    "frappe.desk.form.load.getdoctype",
    {
      doctype: currentDoctype,
      with_parent: 1,
    },
    currentDoctype ? `doctype-meta-${currentDoctype}` : null,
  );

  const {
    data: docData,
    error: fetchError,
    mutate: refetchDoc,
  } = useFrappeGetCall(
    "frappe.desk.form.load.getdoc",
    {
      doctype: currentDoctype,
      name: id,
    },
    currentDoctype && id && !isNew
      ? `doc-detail-${currentDoctype}-${id}`
      : null,
  );

  const { data: notificationData, mutate: refetchNotifications } =
    useFrappeGetCall(
      "frappe.desk.notifications.get_open_count",
      {
        doctype: currentDoctype,
        name: id,
      },
      currentDoctype && id && !isNew
        ? `doc-notifications-${currentDoctype}-${id}`
        : null,
    );

  const { call: updateDoc } = useFrappePostCall("frappe.client.save");
  const { call: saveDocs } = useFrappePostCall(
    "frappe.desk.form.save.savedocs",
  );
  const { call: cancelDoc } = useFrappePostCall("frappe.desk.form.save.cancel");
  const { call: getNextDoc } = useFrappePostCall(
    "frappe.desk.form.utils.get_next",
  );
  const { call: getPreviousDoc } = useFrappePostCall(
    "frappe.desk.form.utils.get_next",
  );

  const [docstatus, setDocstatus] = useState(0);
  const [isSubmittable, setIsSubmittable] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const reloadData = async () => {
    if (!isNew) {
      const updatedDoc = await refetchDoc();
      await refetchNotifications();
      if (updatedDoc?.docs?.[0]) {
        setForm(updatedDoc.docs[0]);
        setDocstatus(updatedDoc.docs[0].docstatus || 0);
      }
    }
  };

  const { hasWorkflow, workflowTransitions, currentWorkflowState, handleWorkflowSuccess } = useWorkflow({
    doctype: currentDoctype,
    docId: id,
    form,
    isNew,
    meta: configData,
  });

  const { call: applyWorkflow } = useFrappePostCall("frappe.model.workflow.apply_workflow");

  const handleWorkflowAction = useCallback(async (action) => {
    if (!currentDoctype || !id) return;
    setIsTransitioning(true);
    try {
      const res = await applyWorkflow({
        doc: { ...form, doctype: currentDoctype, name: id },
        action,
      });
      if (res?.message) {
        ToastTemplates.success(`${action} successful`);
        await handleWorkflowSuccess();
        await reloadData();
      }
    } catch (err) {
      ToastTemplates.error(`Workflow action failed: ${err.message || err}`);
    } finally {
      setIsTransitioning(false);
    }
  }, [currentDoctype, id, form, applyWorkflow, handleWorkflowSuccess, reloadData]);

  useEffect(() => {
    if (isNew) {
      if (Object.keys(form).length === 0) {
        setData({});
        setForm({});
      }
      setIsEditing(true);
    }
  }, [isNew, currentDoctype, setData, setForm]);

  useEffect(() => {
    if (metaError) {
      ToastTemplates.error(
        `Failed to load doctype metadata: ${metaError.message}`,
      );
      return;
    }

    setDoctypeMeta(docTypeMeta);

    if (docTypeMeta?.docs?.length > 0) {
      const meta = docTypeMeta.docs.find((doc) => doc.name === currentDoctype);
      setConfigData(meta);
      if (meta) {
        setIsSubmittable(meta.is_submittable === 1);
      }
    }
  }, [docTypeMeta, metaError]);

  useEffect(() => {
    if (isNew) return;

    if (fetchError) {
      return;
    }

    if (docData) {
      setData(docData);
      if (docData.docs && docData.docs[0]) {
        const doc = docData.docs[0];
        setForm(doc);
        setDocstatus(doc.docstatus || 0);
      }
    }
  }, [docData, fetchError, isNew, setData, setForm]);

  useEffect(() => {
    if (notificationData?.message?.count !== undefined) {
      setNotifications(notificationData.message.count);
    }
  }, [notificationData, setNotifications]);

  useEffect(() => {
    if (currentDoctype && id && !isNew) {
      if (
        prevDocRef.current.doctype !== currentDoctype ||
        prevDocRef.current.id !== id
      ) {
        refetchDoc();
        refetchNotifications();
        prevDocRef.current = { doctype: currentDoctype, id };
      }
    }
  }, [currentDoctype, id, isNew]);

  useEffect(() => {
    if (configData) {
      setIsEditing(true);
    }
  }, [configData]);

  const reloadDocument = async () => {
    buttonActions.handleReload();
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const doc = {
        ...form,
        doctype: currentDoctype,
        name: id,
      };
      const response = await saveDocs({
        doc: JSON.stringify(doc),
        action: "Submit",
      });
      if (response) {
        setData(response);
        if (response.docs && response.docs[0]) {
          ToastTemplates.success("Document submitted successfully!");
          const doc = response.docs[0];
          setForm(doc);
          setDocstatus(doc.docstatus || 0);
        }
      }
    } catch (error) {
      ToastTemplates.error(`Failed to submit: ${error.message || error}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    try {
      setLoading(true);
      const response = await cancelDoc({
        doctype: currentDoctype,
        name: id,
      });
      if (response) {
        setData(response);
        if (response.docs && response.docs[0]) {
          ToastTemplates.success("Document cancelled successfully!");
          const doc = response.docs[0];
          setForm(doc);
          setDocstatus(doc.docstatus || 0);
        }
      }
    } catch (error) {
      ToastTemplates.error(`Failed to cancel: ${error.message || error}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAmend = () => {
    const amendedForm = {
      ...form,
      amended_from: id,
    };
    delete amendedForm.name;
    delete amendedForm.creation;
    delete amendedForm.modified;
    delete amendedForm.modified_by;
    delete amendedForm.owner;
    delete amendedForm.docstatus;
    delete amendedForm.idx;
    setForm(amendedForm);
    const currentPath = location.pathname;
    const newPath = currentPath.replace(/\/[^/]*$/, "/new");
    navigate(newPath);
  };

  const handleSave = async (formData) => {
    try {
      setLoading(true);
      const response = await updateDoc({
        doc: {
          doctype: currentDoctype,
          name: !isNew ? id : undefined,
          ...formData,
        },
      });
      if (response?.message) {
        ToastTemplates.success("Document saved successfully!");
        setData(response.message);
        setForm(response.message);
        setDocstatus(response.message.docstatus || 0);
        setIsEditing(false);

        if (isNew) {
          const currentHash = window.location.hash;
          const nextUrl =
            location.pathname.replace(
              /\/new\/?$/,
              `/${response.message.name}`,
            ) + currentHash;
          navigate(nextUrl, { replace: true });
        }
        await reloadDocument();
      }
    } catch (error) {
      ToastTemplates.error(`Failed to save: ${error.message || error}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveClick = (event) => {
    if (event) event.preventDefault();

    const missingFields = [];
    configData?.fields?.forEach((field) => {
      if (field.hidden) return;

      if (
        field.reqd &&
        (!form[field.fieldname] ||
          form[field.fieldname].toString().trim() === "")
      ) {
        missingFields.push(field.label || field.fieldname);
      }
    });

    if (missingFields.length > 0) {
      ToastTemplates.warning(
        `Please fill in the required fields: ${missingFields.join(", ")}`,
      );
      return;
    }

    const cleanData = (data) => {
      if (data instanceof Date) return data;

      if (Array.isArray(data)) {
        return data
          .map(cleanData)
          .filter(
            (item) =>
              item !== null &&
              item !== undefined &&
              item !== "" &&
              (typeof item !== "object" || Object.keys(item).length > 0),
          );
      }

      if (typeof data === "object" && data !== null) {
        return Object.fromEntries(
          Object.entries(data)
            .map(([key, value]) => [key, cleanData(value)])
            .filter(
              ([_, value]) =>
                value !== null &&
                value !== undefined &&
                value !== "" &&
                (typeof value !== "object" || Object.keys(value).length > 0),
            ),
        );
      }

      return data;
    };

    const cleanedForm = cleanData(form);
    handleSave(cleanedForm);
  };

  const customRouterAdapter = {
    asPath: location.pathname + location.hash,
    push: (path) => navigate(path),
  };

  useKeyEvents(
    () => {},
    handleSaveClick,
    () =>
      buttonActions.handleDuplicate({
        router: customRouterAdapter,
        id,
        form,
        setForm,
      }),
  );

  const wrapButtonProperties = (button, additionalProps) => {
    const wrappedButton = {
      ...button,
      ...additionalProps,
    };
    if (button.action) {
      wrappedButton.action = (event) => {
        button.action({ ...additionalProps, event });
      };
    }
    return wrappedButton;
  };

  const navigateUp = () => {
    navigate(-1);
  };

  const sharedProps = {
    router: customRouterAdapter,
    navigate,
    location,
    id,
    form,
    setForm,
    localConfig: configData,
    openModal,
    setLoading,
    navigateUp,
    data,
    setData,
    reloadData,
    slug: currentDoctype,
    setSmsModalOpen,
    setEmailModalOpen,
    getNextDoc,
    getPreviousDoc,
  };

  const buttons = defaultButtons
    .filter((button) => !isNew || button.label?.toLowerCase() === "save")
    .map((button) => wrapButtonProperties(button, sharedProps));

  const link = `/app/${toUnderscoreLowercase(configData?.name || currentDoctype)}`;

  useEffect(() => {
    const originalDoc = data?.docs?.[0] || data;
    if (!_.isEqual(form, originalDoc)) {
      setIsEditing(true);
    } else {
      setIsEditing(isNew);
    }
  }, [form, data, isNew]);

  if (!currentDoctype) {
    return <div className="p-4 text-center">No Document Type specified.</div>;
  }

  if (!configData) {
    return <></>;
  }

  const currentDoc = data?.docs?.[0] || data || form;

  return (
    <div className="flex h-full max-h-full flex-col overflow-hidden">
      <div className="flex-none">
        <DocHeader
          isEditing={isEditing}
          handleEditClick={() =>
            buttonActions.handleEditClick(setIsEditing, {
              id,
              configData,
              navigate,
            })
          }
          handleSaveClick={handleSaveClick}
          title={isNew ? `New ${configData.name}` : id}
          buttons={buttons}
          link={link}
          docstatus={docstatus}
          isSubmittable={isSubmittable}
          handleSubmit={handleSubmit}
          handleCancel={handleCancel}
          handleAmend={handleAmend}
          data={currentDoc || form}
          hasWorkflow={hasWorkflow}
          workflowTransitions={workflowTransitions}
          currentWorkflowState={currentWorkflowState}
          isTransitioning={isTransitioning}
          onWorkflowAction={handleWorkflowAction}
        />
      </div>
      <div className="flex-1 overflow-y-auto px-3 md:px-4 mt-2 w-full pb-6 md:pb-4">
        <div className="h-full shadow-md shadow-slate-300">
          <DetailForm reloadData={reloadData} />
        </div>
      </div>
      <SendEmail
        isOpen={emailModalOpen}
        msg={"Hi, "}
        email={form?.email || form?.user?.email || form?.customer?.email}
        onRequestClose={() => setEmailModalOpen(false)}
      />
      <SendSms
        isOpen={smsModalOpen}
        msg={"Hi, "}
        phone={form?.phone || form?.user?.phone || form?.customer?.phone}
        onRequestClose={() => setSmsModalOpen(false)}
      />
    </div>
  );
};

export default DoctypeForm;
