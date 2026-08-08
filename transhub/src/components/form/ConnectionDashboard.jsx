/**
 * ConnectionDashboard – renders related-document link cards with smart navigation.
 *
 * Navigation URL construction:
 * 1. link.names from get_open_count → ?name=name1,name2,...
 * 2. Direct Link field on target doctype fields → ?linkFieldname=docname
 * 3. Child table of target doctype has matching field → ?ChildTable.field=docname
 * 4. Fallback → ?name=docname
 *
 * Uses linkFieldname from dashboard config (_dashboard.fieldname or
 * _dashboard.non_standard_fieldnames) to find the matching field on the target side.
 */

import { useConfig } from "@/contexts/ConfigContext";
import { useData } from "@/contexts/DataContext";
import { motion } from "framer-motion";
import { useFrappeGetCall } from "frappe-react-sdk";
import { Plus } from "lucide-react";
import { useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";

/** Cache: doctype name → {allDocs: [...], targetMeta: {...}} */
const metaCache = new Map();

/**
 * Fetch doctype metadata. Returns { allDocs, targetMeta }.
 * allDocs[0] is the target doctype's definition.
 * allDocs[1..n] are child table definitions returned by getdoctype.
 */
async function fetchDoctypeMeta(doctype) {
  if (metaCache.has(doctype)) return metaCache.get(doctype);
  try {
    const res = await fetch("/api/method/frappe.desk.form.load.getdoctype", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ doctype, with_parent: 1 }),
    });
    const data = await res.json();
    const allDocs = data?.message?.docs || data?.docs || [];
    const targetMeta = allDocs.length > 0 ? allDocs[0] : null;
    const result = { allDocs, targetMeta };
    metaCache.set(doctype, result);
    return result;
  } catch {
    return null;
  }
}

/**
 * Build navigation URL using the linkFieldname from dashboard config.
 * Looks for linkFieldname on the target doctype's own fields first.
 * If not found, checks child tables (allDocs[1..n]) for the field.
 */
async function buildUrl(targetDoctype, sourceDoctype, docname, link, isNew, linkFieldname) {
  const slug = targetDoctype.toLowerCase().replace(/ /g, "-");
  if (!docname) return `/app/${slug}`;

  if (isNew) {
    const metaResult = await fetchDoctypeMeta(targetDoctype);
    const targetMeta = metaResult?.targetMeta;
    if (targetMeta?.fields) {
      const targetField = targetMeta.fields.find((f) => f.fieldname === linkFieldname);
      if (targetField) {
        return `/app/${slug}/new?${targetField.fieldname}=${docname}`;
      }
    }
    return `/app/${slug}/new`;
  }

  // 1. If get_open_count returned linked names, use name=IN
  if (link?.names && link.names.length > 0) {
    return `/app/${slug}?name=${link.names.join(",")}`;
  }

  const metaResult = await fetchDoctypeMeta(targetDoctype);
  if (!metaResult?.targetMeta?.fields) return `/app/${slug}`;

  const fields = metaResult.targetMeta.fields;

  // 2. Check target doctype's own fields for the linkFieldname
  const directMatch = fields.find((f) => f.fieldname === linkFieldname);
  if (directMatch) {
    return `/app/${slug}?${directMatch.fieldname}=${docname}`;
  }

  // 3. Check child tables (allDocs[1..n]) for a field matching linkFieldname
  // These are the child table doctype definitions returned by getdoctype
  const childDocTypes = metaResult.allDocs.slice(1);
  for (const childDoc of childDocTypes) {
    if (!childDoc?.fields) continue;
    const childMatch = childDoc.fields.find((f) => f.fieldname === linkFieldname);
    if (childMatch) {
      // Use the child table's name (which is childDoc.name = e.g. "Sales Invoice Item")
      // Combined with the matching field name
      return `/app/${slug}?${childDoc.name}.${childMatch.fieldname}=${docname}`;
    }
  }

  // 4. Fallback: pass docname directly
  return `/app/${slug}?name=${docname}`;
}

const ConnectionDashboard = ({ notifications }) => {
  const { configData } = useConfig();
  const { form } = useData();
  const navigate = useNavigate();
  const processingRef = useRef(new Set());

  const dashboardMeta = configData?.__dashboard || {};
  const {
    fieldname = "customer",
    non_standard_fieldnames = {},
    transactions = [],
    dynamic_links = {},
    internal_links = {},
  } = dashboardMeta;

  const trackableItems = transactions.reduce((acc, group) => {
    if (group?.items) acc.push(...group.items);
    return acc;
  }, []);

  const doctype = configData?.name;
  const docname = form?.name;
  const hasDoc = !!(doctype && docname && trackableItems.length > 0);

  const { data: notificationData } = useFrappeGetCall(
    hasDoc ? "frappe.desk.notifications.get_open_count" : null,
    hasDoc ? { doctype, name: docname, items: trackableItems } : {},
    hasDoc ? `conn-dash-${doctype}-${docname}-${trackableItems.join(",")}` : null,
  );

  const handleNavigate = useCallback(
    async (targetDoctype, link, linkFieldname, isNew) => {
      if (!docname || !targetDoctype) return;
      const key = `${targetDoctype}-${isNew}`;
      if (processingRef.current.has(key)) return;
      processingRef.current.add(key);
      try {
        const url = await buildUrl(targetDoctype, doctype, docname, link, isNew, linkFieldname);
        navigate(url);
      } finally {
        processingRef.current.delete(key);
      }
    },
    [doctype, docname, navigate],
  );

  const countData = notificationData?.message?.count || {};
  const externalLinks = countData?.external_links_found || [];
  const internalLinksFound = countData?.internal_links_found || [];
  const combinedLinks = [...externalLinks, ...internalLinksFound];

  if (combinedLinks.length === 0) return null;

  const linkMap = new Map(combinedLinks.map((link) => [link.doctype, link]));

  const activeSections = transactions.filter((section) =>
    section.items.some((item) => linkMap.has(item)),
  );

  if (activeSections.length === 0) return null;

  return (
    <motion.div
      className="m-2 p-4 bg-slate-50 rounded-xl border border-slate-200"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {activeSections.map((section) => {
          const visibleItems = section.items.filter((item) => linkMap.has(item));

          return (
            <div key={section.label} className="flex flex-col gap-2">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">{section.label}</h3>

              <div className="flex flex-col gap-1.5">
                {visibleItems.map((item) => {
                  const link = linkMap.get(item);
                  const hasCount = link.count > 0 || link.open_count > 0;
                  const linkFieldname = non_standard_fieldnames[link.doctype] || fieldname;
                  const isLinkDisabled = internal_links[item] && (!link.names || link.names.length === 0);

                  return (
                    <div
                      key={link.doctype}
                      className={`group flex items-center justify-between p-2 rounded-lg border transition-all text-xs h-9 ${
                        !docname
                          ? "bg-slate-100/60 border-slate-200/60"
                          : hasCount
                            ? "bg-white border-slate-200 shadow-sm hover:border-purple-300 hover:shadow-md"
                            : "bg-slate-100/60 border-slate-200/60 hover:bg-white hover:border-purple-300 hover:shadow-md"
                      } ${isLinkDisabled ? "opacity-60 pointer-events-none" : ""}`}
                    >
                      {!docname ? (
                        <>
                          <span className="font-medium text-slate-400 truncate max-w-[70%] block">{link.doctype}</span>
                          <span className="text-slate-400 select-none"></span>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => { if (!isLinkDisabled) handleNavigate(link.doctype, link, linkFieldname, false); }}
                            className={`font-medium truncate transition-colors max-w-[70%] block text-left bg-transparent border-none cursor-pointer ${
                              isLinkDisabled ? "text-slate-400 cursor-not-allowed" : "text-slate-600 hover:text-purple-700"
                            }`}
                          >
                            {link.doctype}
                          </button>

                          <div className="flex items-center gap-1.5 ml-2 shrink-0 select-none">
                            <span className={`font-semibold ${hasCount ? "text-slate-800" : "text-slate-400"}`}>
                              {link.count || 0}
                            </span>
                            {link.open_count > 0 && (
                              <span className="px-1.5 py-0.5 text-[9px] font-bold text-white bg-red-500 rounded-full min-w-4 text-center">
                                {link.open_count > 99 ? "99+" : link.open_count}
                              </span>
                            )}
                            <button
                              onClick={() => handleNavigate(link.doctype, link, linkFieldname, true)}
                              className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-purple-600 transition-colors shrink-0 bg-transparent border-none cursor-pointer"
                              title={`Create new ${link.doctype}`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};

export default ConnectionDashboard;