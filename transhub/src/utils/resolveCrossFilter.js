/**
 * Cross-doctype filter resolution utility.
 *
 * When navigating e.g. from a Sales Invoice to Sales Order list with
 * ?sales_invoice=ACC-SINV-2026-00005, there may be no direct "sales_invoice"
 * field on Sales Order. This utility resolves such filters by:
 *
 * 1. Querying the referenced doctype (Sales Invoice) for a link field back
 *    to the current doctype (Sales Order has field "sales_invoice" on the
 *    invoice, or Sales Invoice Item has a "sales_order" field in its child table)
 * 2. Collecting all matching parent doc names
 * 3. Returning a "name IN [...]" filter
 */

/**
 * For a given filter key that doesn't match the current doctype's fields,
 * attempt to resolve it by looking at the referenced doctype.
 *
 * @param {string} filterKey - The URL param key (e.g. "sales_invoice")
 * @param {string} filterValue - The URL param value (e.g. "ACC-SINV-2026-00005")
 * @param {string} currentDoctype - The doctype being viewed (e.g. "Sales Order")
 * @param {Array} currentFields - The fields array of the current doctype
 * @returns {Promise<{resolved: boolean, filter?: Array}>}
 */
export async function resolveCrossDoctypeFilter(filterKey, filterValue, currentDoctype, currentFields) {
  // The filterKey is the target doctype in snake_case (e.g. "sales_invoice")
  // Convert to proper doctype name: "Sales Invoice"
  const targetDoctype = filterKey
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  if (!filterValue || !targetDoctype) {
    return { resolved: false };
  }

  try {
    // Step 1: Check if the current doctype has a Link field pointing to the target doctype
    const directLinkField = currentFields?.find(
      (f) => f.fieldtype === "Link" && f.options === targetDoctype
    );

    if (directLinkField) {
      // Direct field exists - just return a standard filter
      return {
        resolved: true,
        filter: [currentDoctype, directLinkField.fieldname, "=", filterValue],
      };
    }

    // Step 2: Check if the target doctype (or its child tables) has a field linking back to current doctype
    // e.g., Sales Invoice has "sales_order" field, or Sales Invoice Item has "sales_order" field
    // We need to fetch the target doctype's meta to find this
    const meta = await fetchTargetDoctypeMeta(targetDoctype);

    if (!meta) return { resolved: false };

    // Check main doctype fields for a Link field back to currentDoctype
    const reverseLinkField = meta.fields?.find(
      (f) => f.fieldtype === "Link" && f.options === currentDoctype
    );

    if (reverseLinkField) {
      // Found direct link back - query the target doc to get value
      const result = await fetchDocValue(targetDoctype, filterValue, reverseLinkField.fieldname);
      if (result?.name) {
        return {
          resolved: true,
          filter: [currentDoctype, "name", "=", result.name],
        };
      }
      return { resolved: false };
    }

    // Step 3: Check child tables of the target doctype for a link back to currentDoctype
    const childTables = meta.fields?.filter((f) => f.fieldtype === "Table") || [];

    for (const tableField of childTables) {
      const childDoctype = tableField.options;
      if (!childDoctype) continue;

      const childMeta = await fetchTargetDoctypeMeta(childDoctype);
      if (!childMeta) continue;

      const childLinkField = childMeta.fields?.find(
        (f) => f.fieldtype === "Link" && f.options === currentDoctype
      );

      if (childLinkField) {
        // Found in child table - query the child table for distinct parent names
        const names = await fetchDistinctParentNames(
          childDoctype,
          filterValue,
          childLinkField.fieldname,
          targetDoctype,
        );

        if (names.length > 0) {
          return {
            resolved: true,
            filter: [currentDoctype, "name", "in", names],
          };
        }
      }
    }

    return { resolved: false };
  } catch (err) {
    console.error("Cross-doctype filter resolution failed:", err);
    return { resolved: false };
  }
}

/**
 * Fetch doctype metadata to find fields.
 */
async function fetchTargetDoctypeMeta(doctype) {
  try {
    const res = await fetch("/api/method/frappe.desk.form.load.getdoctype", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ doctype, with_parent: 1 }),
    });
    const data = await res.json();
    return data?.message?.docs?.[0] || data?.docs?.[0] || null;
  } catch {
    return null;
  }
}

/**
 * Fetch a single field value from a target document.
 */
async function fetchDocValue(doctype, name, fieldname) {
  try {
    const res = await fetch("/api/method/frappe.client.get_value", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        doctype,
        filters: { name },
        fieldname: fieldname,
      }),
    });
    const data = await res.json();
    return data?.message || null;
  } catch {
    return null;
  }
}

/**
 * Query a child table for distinct parent names linked to a target document.
 * E.g., Sales Invoice Item where parent = "ACC-SINV-..." and sales_order is set
 */
async function fetchDistinctParentNames(childDoctype, parentName, linkField, parentDoctype) {
  try {
    const res = await fetch("/api/method/frappe.client.get_list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        doctype: childDoctype,
        filters: [
          ["parent", "=", parentName],
          ["parenttype", "=", parentDoctype],
          [linkField, "!=", ""],
        ],
        fields: [linkField],
        limit_page_length: 999,
      }),
    });
    const data = await res.json();
    const names = (data?.message || [])
      .map((row) => row[linkField])
      .filter(Boolean);
    return [...new Set(names)];
  } catch {
    return [];
  }
}

export default resolveCrossDoctypeFilter;