/**
 * Hook managing workflow detection, transition fetching, and post-action refresh for DocTypeForm.
 * Ported from nppos approach.
 */

import { useCallback, useEffect, useState } from "react";
import { useFrappePostCall } from "frappe-react-sdk";

export function useWorkflow({ doctype, docId, form, isNew, meta }) {
  const [hasWorkflow, setHasWorkflow] = useState(false);
  const [workflowTransitions, setWorkflowTransitions] = useState([]);
  const [currentWorkflowState, setCurrentWorkflowState] = useState(null);

  const { call: getTransitions } = useFrappePostCall(
    "frappe.model.workflow.get_transitions"
  );

  useEffect(() => {
    if (!meta) return;
    const wfDocs = meta?.__workflow_docs ?? [];
    if (wfDocs.length > 0) {
      const workflowDefs = wfDocs.filter(
        (d) => d.doctype === "Workflow" || (d.workflow_name && d.document_type)
      );
      if (workflowDefs.length > 0) {
        setHasWorkflow(true);
      }
    }
  }, [meta]);

  useEffect(() => {
    if (!isNew && docId && doctype && hasWorkflow) {
      getTransitions({ doctype, name: docId, doc: form })
        .then((res) => {
          setWorkflowTransitions(res?.message ?? []);
        })
        .catch(() => {
          setWorkflowTransitions([]);
        });
    }
  }, [isNew, docId, doctype, form, hasWorkflow, getTransitions]);

  const handleWorkflowSuccess = useCallback(async () => {
    if (hasWorkflow && doctype && docId) {
      try {
        const res = await getTransitions({ doctype, name: docId, doc: form });
        setWorkflowTransitions(res?.message ?? []);
      } catch {
        setWorkflowTransitions([]);
      }
    }
  }, [hasWorkflow, doctype, docId, form, getTransitions]);

  return {
    hasWorkflow,
    workflowTransitions,
    currentWorkflowState,
    handleWorkflowSuccess,
  };
}

export default useWorkflow;