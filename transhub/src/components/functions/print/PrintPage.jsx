
import React, { useEffect, useRef, useState } from "react";
import SecondaryButton from "@/components/common/buttons/Secondary";
import { useData } from "@/contexts/DataContext";
import { useDocumentData } from "@/hooks/useDocumentData";
import { useFrappeGetCall } from "frappe-react-sdk";
import { useParams } from "react-router-dom";
import Select from "react-select";
import { useReactToPrint } from "react-to-print";

const PrintPage = () => {
  const { slug, id } = useParams();
  const [config, setConfig] = useState(null);
  const [PrintComponent, setPrintComponent] = useState(null);
  const [selectedFormat, setSelectedFormat] = useState("");
  const printRef = useRef();
  const [isPreview, setIsPreview] = useState(true);

  const { form } = useData();
  useDocumentData(slug, id, setConfig);

  const { data: printFormatsData } = useFrappeGetCall(
    "frappe.client.get_list",
    {
      doctype: "Print Format",
      filters: { doc_type: slug },
      fields: ["name"],
    },
    slug ? `print-formats-${slug}` : null
  );

  useEffect(() => {
    if (config) {
      setSelectedFormat(config.default_print_format);
    }
  }, [config]);

  useEffect(() => {
    if (!selectedFormat) return;

    const loadPrintComponent = async () => {
      try {
        setPrintComponent(null);
        
        const Component = (
          await import(
            `../../../../print_formats/${selectedFormat}/${selectedFormat}.js`
          )
        ).default;

        setPrintComponent(() => Component);
      } catch (error) {
        console.error("Failed to load print format:", error);
      }
    };

    loadPrintComponent();
  }, [selectedFormat]);

  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    onBeforePrint: () => setIsPreview(false),
    onAfterPrint: () => setIsPreview(true),
  });

  const handlePrintClick = () => {
    setIsPreview(false);
    setTimeout(() => {
      handlePrint();
    }, 1000);
  };

  return (
    <>
      <div
        className={`fixed top-0 left-0 w-full h-full z-50 bg-gray-900 opacity-90 ${
          isPreview ? "hidden" : ""
        }`}
        style={{ top: 0, left: 0, width: "100%", height: "100%", zIndex: 9999 }}
      ></div>
      <div className="p-6 bg-white shadow-lg min-h-[85vh] rounded-lg">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold mb-6 text-center">Print Preview</h1>
          <div className="flex flex-col justify-between items-center mb-4">
            <label className="text-base w-full font-medium text-gray-700">
              Select Print Format:
            </label>
            <Select
              className="w-full"
              options={printFormatsData?.message?.map((format) => ({
                value: format.name,
                label: format.name,
              })) || []}
              value={
                selectedFormat
                  ? { value: selectedFormat, label: selectedFormat }
                  : null
              }
              onChange={(selected) => setSelectedFormat(selected.value)}
            />
          </div>
          <div className="flex gap-4 mb-6">
            <SecondaryButton
              className={"!px-6 !text-xl"}
              onClick={handlePrintClick}
              text="Print"
            />
          </div>
          <div className="border border-gray-300 p-4 rounded-lg shadow-md bg-gray-50">
            {PrintComponent ? (
              <div ref={printRef} className="preview-container">
                <PrintComponent preview={isPreview} data={form} />
              </div>
            ) : (
              <p className="text-center text-gray-500">
                Loading print format...
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default PrintPage;

