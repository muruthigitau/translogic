import React from "react";
import { faFileInvoice } from "@fortawesome/free-solid-svg-icons";
import LinkSection from "@/components/workspace/LinkSection";
import { useParams } from "react-router-dom";
import { getDocsByModule } from "../../utils/generateSidebarData";
import { toTitleCase } from "@/utils/textConvert";

const ModuleDashboard = () => {
  const { id } = useParams();

  const coreDocs = id ? getDocsByModule(id) || [] : [];

  const generateDocLinks = (docList) => {
    return docList?.map((doc) => ({
      href: `/app/${doc.id}`,
      icon: faFileInvoice,
      text: `${doc.name}`,
    }));
  };

  return (
    <div className="flex flex-col space-y-6 w-full px-6">
      <div className="mb-1">
        <h2 className="text-2xl font-semibold">{id && toTitleCase(id)}</h2>
        <p className="text-gray-600"></p>
      </div>

      <div>
        <LinkSection
          title={""}
          description={""}
          links={generateDocLinks(coreDocs)}
          bgColor="bg-gray-100"
          textColor="text-gray-900"
          className="rounded-lg p-4 shadow-sm bg-white"
          cols={6}
        />
      </div>
    </div>
  );
};

export default ModuleDashboard;
