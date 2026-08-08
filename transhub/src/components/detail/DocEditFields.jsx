import DocFieldList from "@/components/detail/DocFieldList";
import { useData } from "@/contexts/DataContext";
import { useFrappeGetCall } from "frappe-react-sdk";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

const DocEditFields = () => {
  const { id } = useParams();
  const { data, setData } = useData();
  const [initialData, setInitialData] = useState(null);

  const { data: docData, error: fetchError } = useFrappeGetCall(
    "frappe.client.get",
    {
      doctype: "DocType",
      name: id,
    },
    id ? `doctype-edit-fields-${id}` : null,
  );

  useEffect(() => {
    if (fetchError) {
      console.error(`Failed to fetch doctype data:`, fetchError);
      return;
    }

    if (docData?.message) {
      setData(docData.message);
      if (docData.message.fields) {
        setInitialData(docData.message.fields);
      }
    }
  }, [docData, fetchError, setData]);

  return <>{initialData && <DocFieldList data={initialData} />}</>;
};

export default DocEditFields;
