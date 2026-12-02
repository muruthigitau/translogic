import DOMPurify from "dompurify";

/**
 * Frappe returns validation errors as HTML snippets inside `_server_messages`
 * (e.g. "over limit by <strong>Amount</strong> <strong>50.0</strong>…").
 * These helpers turn that into clean, safe blocks the hub can render in a
 * styled toast or a warning dialog instead of dumping raw markup.
 */

const ALLOWED_TAGS = ["b", "strong", "i", "em", "u", "br", "p", "ul", "ol", "li", "a", "code"];
const ALLOWED_ATTR = ["href", "target", "rel"];

const stripTags = (html) =>
  String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

/** Sanitize server HTML; falls back to plain text if DOMPurify is unavailable. */
export const sanitizeMessageHtml = (html) => {
  if (typeof DOMPurify?.sanitize !== "function") return stripTags(html);
  return DOMPurify.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR, ADD_ATTR: ["target"] });
};

/** Unwrap Error objects, JSON strings, Frappe envelopes and arrays. */
const decodeEnvelope = (raw) => {
  if (raw === null || raw === undefined) return [];
  if (Array.isArray(raw)) return raw.flatMap(decodeEnvelope);
  if (typeof raw === "object") {
    if (raw.message !== undefined) return decodeEnvelope(raw.message);
    if (raw.title !== undefined) return decodeEnvelope(raw.title);
    return [];
  }

  const text = String(raw).trim();
  if (!text) return [];
  if (text.startsWith("[") || text.startsWith("{")) {
    try {
      return decodeEnvelope(JSON.parse(text));
    } catch {
      return [text];
    }
  }
  return [text];
};

/**
 * Return `{ blocks, plain, isLong, hasContent }` for anything that reached us
 * as an error or a server message.
 */
export const parseServerMessage = (input) => {
  const messages = decodeEnvelope(input instanceof Error ? input.message : input);

  const blocks = [];
  messages.forEach((message) => {
    if (message === null || message === undefined) return;
    let value = message;
    if (typeof value === "string" && value.trim().startsWith("{")) {
      try {
        value = JSON.parse(value);
      } catch {
        value = message;
      }
    }
    if (value && typeof value === "object") {
      value = value.message ?? value.title ?? "";
    }

    String(value ?? "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li)>/gi, "\n")
      .replace(/<li[^>]*>/gi, "• ")
      .split(/\n+/)
      .forEach((line) => {
        const cleaned = line.replace(/<\/?(p|div|ul|ol)[^>]*>/gi, "").trim();
        if (!cleaned) return;
        blocks.push(sanitizeMessageHtml(cleaned));
      });
  });

  const plain = blocks.map(stripTags).join("\n\n");
  return {
    blocks,
    plain,
    hasContent: blocks.length > 0,
    isLong: blocks.length > 1 || plain.length > 120,
  };
};
