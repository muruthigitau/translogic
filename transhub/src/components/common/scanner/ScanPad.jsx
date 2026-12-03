import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, ScanLine, TriangleAlert, XCircle } from "lucide-react";
import { Button, cx } from "@/components/pages/common/ui";
import CameraScanner from "./CameraScanner";

/**
 * Keyboard-scanner and camera-scanner input for a single action.
 *
 * A hardware scanner behaves like a fast keyboard that ends with Enter. Every
 * keystroke is buffered (wherever the focus happens to be) and the lookup runs
 * only when Enter arrives, so slow scanners and hand-typed codes behave the same
 * way. Camera scans come back through the same ``handle`` path, so validation is
 * identical for both.
 */
const RESET_MS = 1500; // forget a half-scanned code after a pause
const MIN_LENGTH = 3;
// A code is letters/digits plus label punctuation — sentences with spaces are not codes.
const CODE_LIKE = /^[A-Za-z0-9\-_.:/?=%&#+]+$/;

const TONES = {
  success: { icon: CheckCircle2, className: "text-emerald-600" },
  warning: { icon: TriangleAlert, className: "text-amber-600" },
  error: { icon: XCircle, className: "text-rose-600" },
};

let logSeq = 0;

const ScanPad = ({
  label = "Scan item",
  hint = "Scan the label with the handheld scanner, or use the camera.",
  disabled = false,
  disabledReason = "",
  onScan,
  extraActions = null,
  className,
}) => {
  const inputRef = useRef(null);
  const queueRef = useRef(Promise.resolve());
  const bufferRef = useRef("");
  const resetTimerRef = useRef(0);
  const lastSubmitRef = useRef({ value: "", at: 0 });
  const onScanRef = useRef(onScan);
  const disabledRef = useRef(disabled);

  onScanRef.current = onScan;
  disabledRef.current = disabled;

  const [value, setValue] = useState("");
  const [pending, setPending] = useState(0);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [log, setLog] = useState([]);

  const pushLog = useCallback((entry) => {
    logSeq += 1;
    setLog((rows) => [{ key: logSeq, ...entry }, ...rows].slice(0, 8));
  }, []);

  const handle = useCallback(
    (raw, source = "scanner") => {
      const code = String(raw || "").trim();
      if (!code || disabledRef.current) return Promise.resolve();

      const now = Date.now();
      if (lastSubmitRef.current.value === code && now - lastSubmitRef.current.at < 1000) {
        return Promise.resolve();
      }
      lastSubmitRef.current = { value: code, at: now };

      setPending((count) => count + 1);
      setValue("");

      // Scans are queued instead of dropped: a fast scanner fires faster than
      // the round trip to the server.
      queueRef.current = queueRef.current
        .then(async () => {
          const result = await onScanRef.current(code);
          if (result !== false) {
            pushLog({
              tone: result?.tone || "success",
              code: result?.code || code,
              message: result?.message || "OK",
              source,
            });
          }
        })
        .catch((error) => {
          pushLog({ tone: "error", code, message: error?.message || "Scan rejected", source });
        })
        .finally(() => {
          setPending((count) => Math.max(0, count - 1));
          const active = document.activeElement;
          if (!disabledRef.current && (!active || active === document.body || active === inputRef.current)) {
            inputRef.current?.focus();
          }
        });

      return queueRef.current;
    },
    [pushLog],
  );

  useEffect(() => {
    if (disabled) return undefined;

    const scheduleReset = () => {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = window.setTimeout(() => {
        bufferRef.current = "";
        // Keep whatever the operator typed in the box; only clear mirrored scans.
        if (document.activeElement !== inputRef.current) setValue("");
      }, RESET_MS);
    };

    // Every keystroke is collected; only Enter performs the lookup.
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;

      const target = event.target;
      const tag = target?.tagName?.toLowerCase() || "";
      const foreignField =
        target !== inputRef.current &&
        (tag === "input" ||
          tag === "textarea" ||
          tag === "select" ||
          Boolean(target?.isContentEditable));

      if (event.key === "Enter") {
        const typed = target === inputRef.current ? String(target.value || "") : "";
        const code = (typed || bufferRef.current).trim();
        bufferRef.current = "";
        window.clearTimeout(resetTimerRef.current);
        if (code.length < MIN_LENGTH) return;

        // Enter in somebody else's field is only a scan when it looks like a code.
        if (foreignField && (!CODE_LIKE.test(code) || !/\d/.test(code))) return;

        event.preventDefault();
        event.stopPropagation();
        if (foreignField) target.value = "";
        setValue("");
        handle(code, "scanner");
        return;
      }

      if (event.key === "Backspace") {
        bufferRef.current = bufferRef.current.slice(0, -1);
        if (!foreignField && target !== inputRef.current) setValue(bufferRef.current);
        return;
      }

      if (event.key.length !== 1) return;

      bufferRef.current += event.key;
      if (!foreignField && target !== inputRef.current) setValue(bufferRef.current);
      scheduleReset();
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      window.clearTimeout(resetTimerRef.current);
    };
  }, [disabled, handle]);

  useEffect(() => {
    if (!disabled) inputRef.current?.focus();
  }, [disabled]);

  return (
    <div className={cx("space-y-3", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[12rem] flex-1">
          <ScanLine
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            ref={inputRef}
            value={value}
            disabled={disabled}
            autoComplete="off"
            spellCheck={false}
            placeholder={
              disabled
                ? disabledReason || "Scanning unavailable"
                : "Scan or type a code, then Enter"
            }
            onChange={(event) => setValue(event.target.value)}
            className={cx(
              "w-full rounded-xl border bg-white py-2 pl-9 pr-3 text-sm font-medium tracking-wide text-slate-800 shadow-sm outline-none transition-colors",
              "placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400",
              disabled
                ? "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400"
                : "border-slate-200 focus:border-purple-400 focus:ring-2 focus:ring-purple-100",
            )}
          />
          {!disabled ? (
            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              {pending ? "Saving…" : "Listening"}
            </span>
          ) : null}
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={Camera}
          disabled={disabled}
          onClick={() => setCameraOpen(true)}
        >
          Camera
        </Button>
        {extraActions}
      </div>

      {!disabled ? <p className="text-[11px] text-slate-500">{hint}</p> : null}

      {log.length ? (
        <ul className="space-y-1">
          {log.map((entry) => {
            const tone = TONES[entry.tone] || TONES.success;
            const Icon = tone.icon;
            return (
              <li
                key={entry.key}
                className="flex items-start gap-2 rounded-lg bg-slate-50/80 px-2.5 py-1.5 text-xs"
              >
                <Icon size={14} className={cx("mt-0.5 shrink-0", tone.className)} />
                <div className="min-w-0">
                  <span className="font-semibold text-slate-700">{entry.code}</span>
                  <span className="ml-1.5 text-slate-500">{entry.message}</span>
                </div>
                <span className="ml-auto shrink-0 text-[10px] uppercase tracking-wide text-slate-400">
                  {entry.source}
                </span>
              </li>
            );
          })}
        </ul>
      ) : null}

      <CameraScanner
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onScan={(decoded) => handle(decoded, "camera")}
        title={label}
        hint={hint}
      />
    </div>
  );
};

export default ScanPad;
