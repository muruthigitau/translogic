import { X } from "lucide-react";
import { useEffect } from "react";

/**
 * Bottom sheet used by the mobile shell for quick create, module switching and
 * other short-lived tasks. Locks background scrolling while open and closes on
 * backdrop tap / Escape.
 */
const MobileSheet = ({
  open,
  title,
  description,
  onClose,
  children,
  footer,
}) => {
  useEffect(() => {
    if (!open) return undefined;

    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1200] flex flex-col justify-end md:hidden">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="mobile-fade-in absolute inset-0 cursor-default bg-slate-900/45 backdrop-blur-[2px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : "Sheet"}
        className="mobile-sheet-up relative w-full overflow-hidden rounded-t-3xl bg-white shadow-[0_-12px_40px_-12px_rgba(15,23,42,0.35)]"
      >
        <div className="flex items-center gap-1 justify-center pt-2">
          <span className="h-1 w-10 rounded-full bg-slate-200" />
        </div>

        <div className="flex items-start justify-between gap-3 px-4 pb-3 pt-2">
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold tracking-tight text-slate-900">
              {title}
            </h2>
            {description ? (
              <p className="mt-0.5 text-xs text-slate-500">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors active:bg-slate-200"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto overscroll-contain px-4 pb-4">
          {children}
        </div>

        {footer ? (
          <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-3 mobile-safe-bottom">
            {footer}
          </div>
        ) : (
          <div className="mobile-safe-bottom" />
        )}
      </div>
    </div>
  );
};

export default MobileSheet;
