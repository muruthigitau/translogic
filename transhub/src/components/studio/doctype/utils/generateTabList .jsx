export const generateTabList = (config) => {
  if (!config?.fields || !Array.isArray(config.fields)) return [];

  const tabs = [];
  const hasTabBreaks = config.fields.some((f) => f.fieldtype === "Tab Break");

  // Create a default fallback tab if the fields do not start with a Tab Break
  if (!hasTabBreaks || config.fields[0]?.fieldtype !== "Tab Break") {
    tabs.push({
      label: "Details",
      fieldname: "tab_default_details",
      fieldtype: "Tab Break",
      is_default: true,
      show_dashboard: 0,
    });
  }

  config.fields.forEach((field) => {
    if (field.fieldtype === "Tab Break") {
      tabs.push({
        label: field.label || field.fieldname,
        fieldname: field.fieldname,
        fieldtype: "Tab Break",
        show_dashboard: field.show_dashboard || 0,
      });
    }
  });

  return tabs;
};

export const getFieldsForTab = (config, currentTab) => {
  if (!config?.fields || !Array.isArray(config.fields)) return [];

  const sections = [];
  let currentSection = null;
  let currentColumn = null;
  let captureActive = false;

  // Determine if we should start capturing fields immediately
  if (!currentTab || currentTab.is_default) {
    captureActive = true;
  }

  config.fields.forEach((field) => {
    // State machine switcher: Toggle capture active state when hitting Tab Breaks
    if (field.fieldtype === "Tab Break") {
      if (currentTab && field.fieldname === currentTab.fieldname) {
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
        columns: [],
      };
      sections.push(currentSection);
      currentColumn = null; // Flush current column references on clean layouts
      return;
    }

    if (field.fieldtype === "Column Break") {
      // Safely ensure a fallback section wrapper exists if fields are poorly sequenced
      if (!currentSection) {
        currentSection = {
          label: "",
          fieldname: `section_fallback_${Math.random().toString(36).substring(2, 6)}`,
          fieldtype: "Section Break",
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

    // Capture child visual fields (Data, Select, Link, Currency, etc.)
    if (!currentSection) {
      currentSection = {
        label: "",
        fieldname: `section_fallback_${Math.random().toString(36).substring(2, 6)}`,
        fieldtype: "Section Break",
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

  // Filter out any completely empty structure components
  return sections.filter((sec) => {
    sec.columns = sec.columns.filter((col) => col.fields.length > 0);
    return sec.columns.length > 0;
  });
};
