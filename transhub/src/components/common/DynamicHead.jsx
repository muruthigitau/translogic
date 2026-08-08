import { useData } from "@/contexts/DataContext";
import parse from "html-react-parser";
import { Helmet } from "react-helmet-async";

const DynamicHead = () => {
  const { websiteSettings } = useData();

  if (!websiteSettings?.head_html) return null;

  const options = {
    replace: (domNode) => {
      if (domNode.type === "script" && domNode.children?.[0]?.data) {
        return <script {...domNode.attribs}>{domNode.children[0].data}</script>;
      }
    },
  };

  const parsedElements = parse(websiteSettings.head_html, options);

  return <Helmet>{parsedElements}</Helmet>;
};

export default DynamicHead;
