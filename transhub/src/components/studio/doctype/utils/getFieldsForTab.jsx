export const getFieldsForTab = (config, tabBreak = null) => {
  if (!config?.fields || !Array.isArray(config.fields)) return [];

  const sections = [];
  let currentSection = null;
  let currentColumn = null;
  let captureActive = false;

  if (!tabBreak || tabBreak.is_default) {
    captureActive = true;
  }

  config.fields.forEach((field) => {
    if (field.fieldtype === "Tab Break") {
      if (tabBreak && field.fieldname === tabBreak.fieldname) {
        captureActive = true;
      } else {
        captureActive = false;
      }
      return;
    }

    if (!captureActive) return;

    if (field.fieldtype === "Section Break") {
      currentSection = {
        label: field.label || "",
        fieldname: field.fieldname,
        fieldtype: "Section Break",
        collapsible: field.collapsible || 0,
        columns: [],
      };
      sections.push(currentSection);
      currentColumn = null;
      return;
    }

    if (field.fieldtype === "Column Break") {
      if (!currentSection) {
        currentSection = {
          label: "",
          fieldname: `section_fallback_${Math.random().toString(36).substring(2, 6)}`,
          fieldtype: "Section Break",
          collapsible: 0,
          columns: [],
        };
        sections.push(currentSection);
      }

      currentColumn = {
        label: field.label || "",
        fieldname: field.fieldname,
        fieldtype: "Column Break",
        fields: [],
      };
      currentSection.columns.push(currentColumn);
      return;
    }

    if (!currentSection) {
      currentSection = {
        label: "",
        fieldname: `section_fallback_${Math.random().toString(36).substring(2, 6)}`,
        fieldtype: "Section Break",
        collapsible: 0,
        columns: [],
      };
      sections.push(currentSection);
    }

    if (!currentColumn) {
      currentColumn = {
        label: "",
        fieldname: `column_fallback_${Math.random().toString(36).substring(2, 6)}`,
        fieldtype: "Column Break",
        fields: [],
      };
      currentSection.columns.push(currentColumn);
    }

    currentColumn.fields.push(field);
  });

  return sections.filter((sec) => {
    sec.columns = sec.columns.filter((col) => col.fields.length > 0);
    return sec.columns.length > 0;
  });
};
