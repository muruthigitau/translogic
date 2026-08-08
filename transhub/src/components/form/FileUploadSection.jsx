import {
  faExclamationTriangle,
  faPaperclip,
  faPlus,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useFrappeFileUpload, useFrappePostCall } from "frappe-react-sdk";
import { useRef, useState } from "react";

const FileUploadSection = ({
  currentDoctype,
  currentName,
  attachments,
  setAttachments,
  reloadData,
}) => {
  const { upload } = useFrappeFileUpload();
  const fileInputRef = useRef(null);
  const [fileToDelete, setFileToDelete] = useState(null);

  const { call: removeAttachmentCall } = useFrappePostCall(
    "frappe.desk.form.utils.remove_attach",
  );

  const handleTriggerUpload = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      const fileArgs = {
        is_private: 0,
        folder: "Home/Attachments",
        doctype: currentDoctype,
        docname: currentName,
      };

      try {
        await upload(selectedFile, fileArgs);
        if (reloadData) reloadData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!fileToDelete) return;
    try {
      await removeAttachmentCall({
        fid: fileToDelete.name,
        dt: currentDoctype,
        dn: currentName,
      });
      setAttachments((prev) =>
        prev.filter((item) => item.name !== fileToDelete.name),
      );
      if (reloadData) reloadData();
    } catch (err) {
      console.error(err);
    } finally {
      setFileToDelete(null);
    }
  };

  return (
    <div className="border border-purple-100/60 p-3 rounded-2xl space-y-3 bg-white relative">
      <div className="flex items-center justify-between text-slate-400 py-0.5">
        <span className="flex items-center gap-2 font-bold uppercase tracking-wider text-[10px] text-slate-500">
          <FontAwesomeIcon icon={faPaperclip} className="w-3.5 text-center" />{" "}
          Attachments
        </span>
        <button
          onClick={handleTriggerUpload}
          className="w-5 h-5 rounded-lg flex items-center justify-center text-slate-500 hover:bg-purple-50 hover:text-purple-600 transition-all duration-300 border border-purple-100/40 shadow-xs bg-white"
        >
          <FontAwesomeIcon icon={faPlus} className="text-[10px]" />
        </button>
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="space-y-2">
        {attachments.map((file, index) => (
          <div
            key={file.name || index}
            className="flex items-center justify-between group/file py-1 px-2 rounded-xl bg-white border border-purple-100/40 shadow-2xs hover:border-purple-200 transition-colors"
          >
            <a
              href={file.file_url}
              target="_blank"
              rel="noreferrer"
              className="text-black font-semibold hover:text-purple-600 truncate max-w-[85%] transition-colors"
            >
              {file.file_name}
            </a>
            <button
              onClick={() => setFileToDelete(file)}
              className="text-slate-400 hover:text-red-500 opacity-0 group-hover/file:opacity-100 transition-opacity p-0.5"
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>
        ))}
        {attachments.length === 0 && (
          <p className="text-slate-400 text-[11px] italic px-1">
            No files attached
          </p>
        )}
      </div>

      {fileToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs select-none">
          <div className="w-full max-w-sm overflow-hidden bg-white rounded-2xl border border-purple-100 shadow-xl p-5 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-red-50 flex items-center justify-center text-red-500 shrink-0 border border-red-100">
                <FontAwesomeIcon
                  icon={faExclamationTriangle}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <h3 className="text-slate-900 font-bold text-sm tracking-wide">
                  Delete Attachment
                </h3>
                <p className="text-slate-500 text-xs leading-relaxed">
                  Are you sure you want to remove{" "}
                  <span className="font-semibold text-slate-800 break-all">
                    {fileToDelete.file_name}
                  </span>
                  ? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={() => setFileToDelete(null)}
                className="px-3 py-1.5 rounded-xl border border-purple-100 text-slate-600 hover:bg-slate-50 font-medium transition-colors text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-3 py-1.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-medium shadow-xs transition-colors text-xs"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUploadSection;
