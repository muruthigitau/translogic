import MessageBody from "@/components/common/toast/MessageBody";
import { Modal } from "@/components/pages/common/ui";
import { useModal } from "@/contexts/ModalContext";
import { AlertTriangle, HelpCircle, Info } from "lucide-react";

const TONES = {
  primary: {
    icon: HelpCircle,
    iconClass: "bg-purple-50 text-purple-600",
    button:
      "bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 text-white shadow-md shadow-purple-500/25 hover:brightness-110",
  },
  danger: {
    icon: AlertTriangle,
    iconClass: "bg-rose-500 text-rose-600",
    button:
      "bg-rose-600 text-white shadow-sm shadow-rose-500/25 hover:bg-rose-700",
  },
  warning: {
    icon: AlertTriangle,
    iconClass: "bg-amber-50 text-amber-600",
    button:
      "bg-amber-500 text-white shadow-sm shadow-amber-500/25 hover:bg-amber-600",
  },
  info: {
    icon: Info,
    iconClass: "bg-sky-50 text-sky-600",
    button:
      "bg-gradient-to-tl from-sky-600 via-sky-500 to-cyan-500 text-white shadow-md shadow-sky-500/25 hover:brightness-110",
  },
};

/**
 * App-wide confirmation / message dialog. Replaces native `window.confirm` and
 * `window.alert`, and stays the same visual language as the message dialogs.
 */
const ContextConfirmationModal = () => {
  const { modalState, closeModal, acceptModal } = useModal();
  const {
    isOpen,
    title,
    message,
    confirmText,
    cancelText,
    tone,
    hideCancel,
    confirmButtonStyles,
  } = modalState;

  if (!isOpen) return null;

  const palette = TONES[tone] || TONES.primary;
  const Icon = palette.icon;

  return (
    <Modal
      open
      title={title || "Please confirm"}
      onClose={closeModal}
      footer={
        <>
          {hideCancel ? null : (
            <button
              type="button"
              onClick={closeModal}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-purple-300 hover:text-purple-700"
            >
              {cancelText || "Cancel"}
            </button>
          )}
          <button
            type="button"
            onClick={acceptModal}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${palette.button} ${confirmButtonStyles}`}
          >
            {confirmText || "Confirm"}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${palette.iconClass}`}
        >
          <Icon size={18} />
        </span>
        <div className="min-w-0 flex-1">
          {typeof message === "string" ? (
            <MessageBody blocks={message} tone="slate" />
          ) : (
            message
          )}
        </div>
      </div>
    </Modal>
  );
};

export default ContextConfirmationModal;
