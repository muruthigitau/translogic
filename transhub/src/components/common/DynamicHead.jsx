import { useData } from "@/contexts/DataContext";
import useBranding from "@/hooks/useBranding";
import parse from "html-react-parser";
import { Helmet } from "react-helmet-async";

const DynamicHead = () => {
  const { websiteSettings } = useData();
  const { title } = useBranding();

  const options = {
    replace: (domNode) => {
      if (domNode.type === "script" && domNode.children?.[0]?.data) {
        return <script {...domNode.attribs}>{domNode.children[0].data}</script>;
      }
    },
  };

  const parsedElements = websiteSettings?.head_html
    ? parse(websiteSettings.head_html, options)
    : null;

  return (
    <Helmet>
      <title>{title}</title>
      {parsedElements}
    </Helmet>
  );
};

export default DynamicHead;
