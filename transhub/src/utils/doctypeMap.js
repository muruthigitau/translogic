/**
 * Doctype slug mapping utility.
 *
 * Converts between URL-friendly slugs and actual Frappe doctype names.
 * This allows routes like /app/pos-closing-entry to map to "POS Closing Entry".
 *
 * Ported from nppos approach (np-pos/src/lib/doctype-map.ts).
 */

const DOCTYPE_MAP = {};

/** Reverse map: doctype name -> slug */
const REVERSE_MAP = {};

/**
 * Convert a URL slug to a Frappe doctype name.
 * Falls back to a best-effort conversion (capitalize words, replace hyphens with spaces).
 */
export function slugToDoctype(slug) {
  if (DOCTYPE_MAP[slug]) return DOCTYPE_MAP[slug];

  // Best-effort: "sales-invoice" -> "Sales Invoice"
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Convert a Frappe doctype name to a URL slug.
 * Falls back to a best-effort conversion.
 */
export function doctypeToSlug(doctype) {
  if (REVERSE_MAP[doctype]) return REVERSE_MAP[doctype];

  // Best-effort: "Sales Invoice" -> "sales-invoice"
  return doctype.toLowerCase().replace(/ /g, "-");
}

/**
 * Register a custom doctype mapping.
 */
export function registerDoctype(slug, doctype) {
  DOCTYPE_MAP[slug] = doctype;
  REVERSE_MAP[doctype] = slug;
}

export default DOCTYPE_MAP;