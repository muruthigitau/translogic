import SecondaryButton from "@/components/common/buttons/Secondary";
import Modal from "@/components/common/modal/Modal";
import { useFrappeGetCall, useFrappeGetDocList } from "frappe-react-sdk";
import { useParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import Select from "react-select";
import { useReactToPrint } from "react-to-print";

const PrintModal = ({ form, onClose, isOpen }) => {
  const { slug, id } = useParams();
  const [printData, setPrintData] = useState(null);
  const [PrintComponent, setPrintComponent] = useState(null);
  const [selectedFormat, setSelectedFormat] = useState("");
  const printRef = useRef();
  const [isPreview, setIsPreview] = useState(true);

  const { data: doctypeMeta } = useFrappeGetCall(
    "frappe.client.get",
    {
      doctype: "DocType",
      name: slug,
    },
    slug ? `doctype-meta-${slug}` : null,
  );

  const { data: printsData } = useFrappeGetDocList("Print Format", {
    fields: ["name", "doc_type", "module"],
    filters: { doc_type: slug },
  });

  useEffect(() => {
    if (doctypeMeta?.message?.default_print_format) {
      setSelectedFormat(doctypeMeta.message.default_print_format);
    } else if (printsData && printsData.length > 0) {
      setSelectedFormat(printsData[0].name);
    }
  }, [doctypeMeta, printsData]);

  useEffect(() => {
    if (!selectedFormat || !printsData) return;

    const loadPrintComponent = async () => {
      try {
        setPrintComponent(null);
        const formatMeta = printsData.find((f) => f.name === selectedFormat);

        if (!formatMeta) throw new Error("Format meta not found");

        const moduleName = formatMeta.module.toLowerCase().replace(/\s+/g, "_");
        const formatName = selectedFormat.toLowerCase().replace(/\s+/g, "_");

        const Component = (
          await import(
            `@/components/print_formats/${moduleName}/${formatName}.js`
          )
        ).default;

        setPrintComponent(() => Component);
      } catch (error) {
        console.error("Failed to load print format component:", error);
      }
    };

    loadPrintComponent();
  }, [selectedFormat, printsData]);

  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    onBeforePrint: () => setIsPreview(false),
    onAfterPrint: () => setIsPreview(true),
  });

  const handlePrintClick = () => {
    setIsPreview(false);
    setTimeout(() => {
      handlePrint();
    }, 500);
  };

  return (
    <>
      <div
        className={`fixed top-0 left-0 w-full h-full z-50 bg-gray-900 opacity-90 ${
          isPreview ? "hidden" : ""
        }`}
        style={{ top: 0, left: 0, width: "100%", height: "100%", zIndex: 9999 }}
      ></div>
      <div
        className={`${
          isOpen
            ? "p-6 bg-white shadow-lg min-h-[85vh] w-full rounded-lg"
            : "hidden"
        }`}
      >
        <Modal isOpen={isOpen} onClose={onClose} position={"top"}>
          <div className="!w-[70vw] mx-auto">
            <h1 className="text-2xl font-bold mb-6 text-center">
              Print Preview
            </h1>
            <div className="flex flex-col justify-between items-center mb-4">
              <label className="text-base w-full font-medium text-gray-700">
                Select Print Format:
              </label>
              <Select
                className="w-full"
                options={printsData?.map((format) => ({
                  value: format.name,
                  label: format.name,
                }))}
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
                  Loading print format component...
                </p>
              )}
            </div>
          </div>
        </Modal>
      </div>
    </>
  );
};

export default PrintModal;
