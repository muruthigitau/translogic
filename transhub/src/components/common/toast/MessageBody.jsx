import { sanitizeMessageHtml } from "@/utils/serverMessages";

const TONE_TEXT = {
  error: "text-rose-700",
  warning: "text-amber-700",
  success: "text-emerald-700",
  info: "text-sky-700",
  slate: "text-slate-700",
};

/**
 * Renders one or more server messages: plain strings are printed as-is,
 * HTML snippets (already sanitized) keep their bold/highlighted emphasis.
 */
const MessageBody = ({ blocks, tone = "slate", className = "" }) => {
  const list = (Array.isArray(blocks) ? blocks : [blocks]).filter(
    (block) => block !== null && block !== undefined && String(block).trim() !== "",
  );

  if (!list.length) return null;

  return (
    <div
      className={`space-y-1.5 text-sm leading-relaxed ${
        TONE_TEXT[tone] || TONE_TEXT.slate
      } ${className}`}
    >
      {list.map((block, index) => {
        const value = String(block);
        const isHtml = /<\/?[a-z][\s\S]*>/i.test(value);
        const key = `${index}-${value.slice(0, 24)}`;
        return isHtml ? (
          <p
            key={key}
            className="[&_a]:font-semibold [&_a]:underline [&_strong]:font-bold [&_b]:font-bold"
            dangerouslySetInnerHTML={{ __html: sanitizeMessageHtml(value) }}
          />
        ) : (
          <p key={key}>{value}</p>
        );
      })}
    </div>
  );
};

export default MessageBody;
