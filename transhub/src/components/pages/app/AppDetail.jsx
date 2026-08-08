import { useNavbar } from "@/contexts/NavbarContext";
import { useEffect, useMemo } from "react";
import { useParams } from "react-router-dom";
import DoctypeForm from "../../form";
import { slugToDoctype } from "@/utils/doctypeMap";

const AppDetail = () => {
  const { updateDashboardText, updatePageInfo } = useNavbar();
  const { doctype: slug } = useParams();
  const doctype = useMemo(() => slugToDoctype(slug), [slug]);

  useEffect(() => {
    updateDashboardText(doctype);
    updatePageInfo({ text: doctype, link: `/app/${slug}` });
  }, [doctype, slug, updateDashboardText, updatePageInfo]);

  return <DoctypeForm doctypeName={doctype} />;
};

export default AppDetail;
