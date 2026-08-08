import { useNavbar } from "@/contexts/NavbarContext";
import { useEffect, useMemo } from "react";
import { useParams } from "react-router-dom";
import DoctypeListTable from "../../list/doctype/DoctypeListTable";
import { slugToDoctype } from "@/utils/doctypeMap";

const AppList = () => {
  const { updateDashboardText, updatePageInfo } = useNavbar();
  const { doctype: slug } = useParams();
  const doctype = useMemo(() => slugToDoctype(slug), [slug]);

  useEffect(() => {
    updateDashboardText(doctype);
    updatePageInfo({ text: doctype, link: `/app/${slug}` });
  }, [doctype, slug, updateDashboardText, updatePageInfo]);

  return <DoctypeListTable doctypeName={doctype} title={doctype} />;
};

export default AppList;
