import {
  faImage,
  faPen,
  faSpinner,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useFrappeFileUpload, useFrappePostCall } from "frappe-react-sdk";
import { useRef, useState } from "react";
import { useModal } from "@/contexts/ModalContext";
import { notify } from "@/utils/notify";

/**
 * Image field of the document (doctype `image_field`).
 * With no image it shows a placeholder that opens the file picker; with an
 * image it offers change and delete.
 */
const ImageFieldSection = ({
  doctype,
  name,
  fieldname,
  label = "Image",
  imageUrl,
  canEdit = true,
  reloadData,
}) => {
  const { upload } = useFrappeFileUpload();
  const { call: setValue } = useFrappePostCall("frappe.client.set_value");
  const { confirm } = useModal();

  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const openPicker = () => {
    if (!canEdit || busy) return;
    inputRef.current?.click();
  };

  const saveValue = async (value) => {
    await setValue({ doctype, name, fieldname, value: value || "" });
    if (reloadData) await reloadData();
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBusy(true);
    try {
      const uploaded = await upload(file, {
        is_private: 0,
        doctype,
        docname: name,
      });
      const url = uploaded?.file_url || uploaded?.message?.file_url;
      if (!url) {
        notify.error("The upload did not return a file URL.");
        return;
      }
      await saveValue(url);
      notify.success(`${label} updated`);
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = await confirm({
      title: `Remove ${label.toLowerCase()}?`,
      message:
        "The image will be detached from this document. The uploaded file stays in the attachments list.",
      tone: "danger",
      confirmText: "Remove image",
    });
    if (!confirmed) return;

    setBusy(true);
    try {
      await saveValue("");
      notify.success(`${label} removed`);
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy(false);
    }
  };

  const actionButton =
    "flex h-7 w-7 items-center justify-center rounded-lg border border-purple-100/60 bg-white/95 text-slate-500 shadow-xs backdrop-blur transition-colors hover:text-purple-600 hover:border-purple-200 disabled:opacity-50";

  return (
    <div className="rounded-2xl border border-purple-100 bg-white shadow-xs overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2">
        <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          <FontAwesomeIcon icon={faImage} className="w-3.5 text-center" /> {label}
        </span>
        {imageUrl ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={openPicker}
              disabled={!canEdit || busy}
              title="Change image"
              className={actionButton}
            >
              <FontAwesomeIcon icon={busy ? faSpinner : faPen} spin={busy} className="text-[10px]" />
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={!canEdit || busy}
              title="Remove image"
              className={`${actionButton} hover:text-rose-600 hover:border-rose-200`}
            >
              <FontAwesomeIcon icon={faTrash} className="text-[10px]" />
            </button>
          </div>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFile}
      />

      {imageUrl ? (
        <button
          type="button"
          onClick={openPicker}
          disabled={!canEdit || busy}
          title={canEdit ? "Click to change the image" : undefined}
          className="flex min-h-[180px] w-full items-center justify-center p-3 transition-colors hover:bg-purple-50/30 disabled:cursor-default"
        >
          <img
            src={imageUrl}
            alt={label}
            className="max-h-64 max-w-full rounded-xl border border-purple-50 object-contain shadow-xs"
          />
        </button>
      ) : (
        <button
          type="button"
          onClick={openPicker}
          disabled={!canEdit || busy}
          className="m-3 flex h-40 w-[calc(100%-1.5rem)] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-purple-200 bg-purple-50/40 text-purple-500 transition-colors hover:border-purple-300 hover:bg-purple-50 disabled:opacity-60"
        >
          <FontAwesomeIcon icon={busy ? faSpinner : faImage} spin={busy} className="text-xl" />
          <span className="text-[11px] font-semibold">
            {busy ? "Uploading…" : `Add ${label.toLowerCase()}`}
          </span>
          <span className="text-[10px] text-purple-400">PNG, JPG or SVG</span>
        </button>
      )}
    </div>
  );
};

export default ImageFieldSection;
