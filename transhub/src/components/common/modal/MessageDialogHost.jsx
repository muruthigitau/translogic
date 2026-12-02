import { useEffect, useState } from "react";
import { AlertTriangle, Info, XCircle } from "lucide-react";
import { Modal } from "@/components/pages/common/ui";
import MessageBody from "@/components/common/toast/MessageBody";
import {
  closeMessageDialog,
  getMessageDialog,
  subscribeMessageDialog,
} from "./messageDialogStore";

const TONES = {
  error: {
    icon: XCircle,
    iconClass: "bg-rose-50 text-rose-600",
    barClass: "bg-rose-50",
    title: "Please check this before continuing",
  },
  warning: {
    icon: AlertTriangle,
    iconClass: "bg-amber-50 text-amber-600",
    barClass: "bg-amber-500",
    title: "Heads up",
  },
  info: {
    icon: Info,
    iconClass: "bg-sky-50 text-sky-600",
    barClass: "bg-sky-500",
    title: "Information",
  },
};

/**
 * Renders blocking server messages (e.g. ERPNext's over-billing warning) inside
 * a readable dialog instead of a toast full of raw HTML.
 */
const MessageDialogHost = () => {
  const [dialog, setDialog] = useState(getMessageDialog());

  useEffect(() => subscribeMessageDialog(setDialog), []);

  if (!dialog) return null;

  const tone = TONES[dialog.tone] || TONES.error;
  const Icon = tone.icon;

  return (
    <Modal
      open
      title={dialog.title || tone.title}
      onClose={closeMessageDialog}
      footer={
        <button
          type="button"
          onClick={closeMessageDialog}
          className="rounded-lg bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-purple-500/25 transition hover:brightness-110"
        >
          Got it
        </button>
      }
    >
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone.iconClass}`}
        >
          <Icon size={18} />
        </span>
        <div className={`min-w-0 flex-1 border-l-2 pl-3 ${tone.barClass}`}>
          <MessageBody blocks={dialog.blocks} tone={dialog.tone} />
        </div>
      </div>
    </Modal>
  );
};

export default MessageDialogHost;
