import DoctypeForm from "@/components/form";
import { useData } from "@/contexts/DataContext";
import { useFrappeGetCall } from "frappe-react-sdk";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "react-toastify";

const DocDetail = ({ doctypeName }) => {
  const { data, setData } = useData();
  const { id } = useParams();
  const currentDoctype = doctypeName;

  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  const { data: docTypeMeta, error: metaError } = useFrappeGetCall(
    "frappe.desk.form.load.getdoctype",
    {
      doctype: currentDoctype,
    },
    currentDoctype ? `doctype-meta-${currentDoctype}` : null,
  );

  const {
    data: docData,
    error: fetchError,
    mutate: refetchDoc,
  } = useFrappeGetCall(
    "frappe.client.get",
    {
      doctype: currentDoctype,
      name: id,
    },
    currentDoctype && id ? `doc-detail-${currentDoctype}-${id}` : null,
  );

  useEffect(() => {
    if (metaError) {
      toast.error(`Failed to load doctype metadata: ${metaError.message}`);
      setLoading(false);
      return;
    }

    if (docTypeMeta?.message) {
      const meta = docTypeMeta.message;
      setConfig({
        fields: meta.fields || [],
        name: meta.name,
        doctype: meta.name,
        title_field: meta.title_field,
        image_field: meta.image_field,
      });
      setLoading(false);
    }
  }, [docTypeMeta, metaError]);

  useEffect(() => {
    if (fetchError) {
      // toast.error(`Failed to fetch data: ${fetchError.message || fetchError}`);
      return;
    }

    if (docData?.message) {
      setData(docData.message);
    }
  }, [docData, fetchError, setData]);

  useEffect(() => {
    if (currentDoctype && id) {
      refetchDoc();
    }
  }, [currentDoctype, id, refetchDoc]);

  if (!currentDoctype) {
    return <div className="p-4 text-center">No Document Type specified.</div>;
  }

  if (loading || !config || !data) {
    return <div className="p-4 text-center">Loading...</div>;
  }

  return <DoctypeForm config={config} initialData={data} type="detail" />;
};

export default DocDetail;
