import ToastTemplates from "@/components/common/toast/ToastTemplates";
import { openMessageDialog } from "@/components/common/modal/messageDialogStore";
import { parseServerMessage } from "@/utils/serverMessages";

/**
 * Single entry point for user feedback: short messages become styled toasts,
 * long or multi-paragraph server messages (ERPNext validation warnings, over
 * billing limits, …) open a readable dialog instead.
 */

const DEDUPE_WINDOW = 1500; // ms
const recent = new Map();

const shouldSkip = (key) => {
  const now = Date.now();
  const last = recent.get(key);
  if (last && now - last < DEDUPE_WINDOW) return true;
  recent.set(key, now);
  return false;
};

const normalise = (input) => {
  if (input instanceof Error) return input;
  if (typeof input === "string" && input.trim()) return input;
  if (input?.message) return input;
  return "Something went wrong. Please try again.";
};

const show = (tone, input, { title, modal, asDialog } = {}) => {
  const parsed = parseServerMessage(normalise(input));
  const blocks = parsed.blocks.length ? parsed.blocks : ["Something went wrong."];
  const key = `${tone}:${parsed.plain || blocks.join("|")}`;
  if (shouldSkip(key)) return;

  if (modal || asDialog || (tone === "error" && parsed.isLong)) {
    openMessageDialog({ tone, blocks, title });
    return;
  }

  const handler = ToastTemplates[tone] || ToastTemplates.info;
  handler(blocks.length === 1 ? blocks[0] : blocks);
};

export const notify = {
  success: (message) => show("success", message),
  info: (message) => show("info", message),
  warning: (message, options) => show("warning", message, options),
  error: (message, options) => show("error", message, options),
  dialog: (message, options = {}) => show(options.tone || "error", message, { ...options, modal: true }),
};

export default notify;
