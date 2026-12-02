import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { API, callGet, callPost } from "@/components/pages/common/api";
import { notify } from "@/utils/notify";

const CompanyContext = createContext(null);

export const useCompany = () => useContext(CompanyContext);

/**
 * Tracks the working company for the session. Switching persists the value as
 * the user's default (`frappe.defaults`), so every new document — in the hub
 * or the desk — is created for that company.
 */
export const CompanyProvider = ({ children }) => {
  const [company, setCompany] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const context = await callGet(API.company.context);
      setCompany(context?.company || null);
      setCompanies(context?.companies || []);
    } catch (error) {
      notify.error(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const switchCompany = useCallback(async (next) => {
    if (!next || next === company) return;
    try {
      // Frappe's own session defaults endpoint; `company` is the scrubbed key.
      await callPost(API.core.setSessionDefaults, {
        default_values: JSON.stringify({ company: next }),
      });
      setCompany(next);
      // Reload so every open screen and bootstrap picks up the new default.
      window.location.reload();
    } catch (error) {
      notify.error(error.message);
    }
  }, [company]);

  const value = useMemo(
    () => ({ company, companies, loading, switchCompany, reload: load }),
    [company, companies, loading, switchCompany, load],
  );

  return <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>;
};

export default CompanyContext;
