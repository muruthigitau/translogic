export const handleDuplicate = (props) => {
  const { router, id, form, setForm } = props || {};

  const fieldsToRemove = [
    "name",
    "id",
    "amended_from",
    "modified",
    "created",
    "created_by",
    "modified_by",
    "owner",
    "docstatus",
    "idx",
    "_next",
    "_prev",
  ];

  const cleanObject = (obj) => {
    if (Array.isArray(obj)) {
      return obj.map(cleanObject);
    }

    if (typeof obj === "object" && obj !== null) {
      return Object.fromEntries(
        Object.entries(obj)
          .filter(([key]) => !fieldsToRemove.includes(key))
          .map(([key, value]) => [key, cleanObject(value)]),
      );
    }

    return obj;
  };

  const cleanedForm = cleanObject(form);
  setForm(cleanedForm);

  const currentPath = router?.asPath || window.location.pathname;
  const newPath = currentPath.replace(/\/[^/]*$/, "/new");

  if (router?.push) {
    router.push(newPath);
  } else {
    window.location.href = newPath;
  }
};
