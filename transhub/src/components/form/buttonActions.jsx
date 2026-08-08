export const handlePrint = () => {};

export const handleSendSMS = () => {};

export const handleEmail = () => {};

export const handleJumpToField = () => {};

export const handleDuplicate = (props) => {
  const { navigate, location, id, form, setForm, localConfig } = props;

  const removeIdField = (data) => {
    if (Array.isArray(data)) {
      return data
        .map(removeIdField)
        .filter((item) => item !== null && item !== undefined);
    } else if (typeof data === "object" && data !== null) {
      return Object.fromEntries(
        Object.entries(data)
          .map(([key, value]) => {
            return [
              key !== "id" && key !== "name" ? key : null,
              removeIdField(value),
            ];
          })
          .filter(([key]) => key !== null),
      );
    }
    return data;
  };

  const removeNoCopyFields = (data) => {
    if (Array.isArray(data)) {
      return data
        .map(removeNoCopyFields)
        .filter((item) => item !== null && item !== undefined);
    } else if (typeof data === "object" && data !== null) {
      return Object.fromEntries(
        Object.entries(data)
          .filter(([key]) => {
            const fieldConfig = localConfig?.fields?.find(
              (field) => field.fieldname === key,
            );
            const noCopy = fieldConfig?.no_copy;
            return !noCopy || (noCopy !== true && noCopy !== 1);
          })
          .map(([key, value]) => [key, removeNoCopyFields(value)]),
      );
    }
    return data;
  };

  const newForm = removeIdField(form);
  const cleanedForm = removeNoCopyFields(newForm);
  setForm(cleanedForm);

  const currentPath = location.pathname;
  const newPath = currentPath.replace(/\/[^/]*$/, "/new");

  navigate(newPath);
};

export const handleCopyToClipboard = () => {};

export const handleReload = () => {};

export const handleRemindMe = () => {};

export const handleUndo = () => {};

export const handleRedo = () => {};

export const handleEditDocType = () => {};

export const handleNew = () => {};
