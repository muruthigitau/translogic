import { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, QrCode, XCircle } from "lucide-react";
import { Button, Modal, cx } from "@/components/pages/common/ui";

/**
 * Camera based QR / barcode reader.
 *
 * The decoder is imported lazily so the (fairly large) library is only fetched
 * when somebody actually opens the camera. Both QR codes and 1D barcodes are
 * supported; whatever text is decoded is handed back untouched so the server can
 * pull the item code out of it.
 */
const CameraScanner = ({ open, onClose, onScan, title = "Scan with camera", hint }) => {
  const regionId = useRef(`camera-scanner-${Math.random().toString(36).slice(2, 9)}`);
  const scannerRef = useRef(null);
  const handledRef = useRef(false);
  const onScanRef = useRef(onScan);
  const onCloseRef = useRef(onClose);
  const [status, setStatus] = useState("ending");
  const [error, setError] = useState("");
  const [lastCode, setLastCode] = useState("");

  onScanRef.current = onScan;
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;

    handledRef.current = false;
    setStatus("starting");
    setError("");
    setLastCode("");

    let cancelled = false;

    const boot = async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;

        const scanner = new Html5Qrcode(regionId.current, { verbose: false });
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          { fps: 12, qrbox: { width: 260, height: 200 }, aspectRatio: 1.3 },
          (decoded) => {
            if (handledRef.current) return;
            handledRef.current = true;
            setLastCode(decoded);
            setStatus("found");
            onScanRef.current?.(decoded);
            window.setTimeout(() => {
              if (!cancelled) onCloseRef.current?.();
            }, 320);
          },
          () => {
            /* frames without a code are normal */
          },
        );

        if (!cancelled) setStatus("scanning");
      } catch (err) {
        if (cancelled) return;
        setStatus("error");
        setError(
          err?.message ||
            "Camera unavailable. Allow camera access, or use the scanner box / keyboard scanner.",
        );
      }
    };

    boot();

    return () => {
      cancelled = true;
      const scanner = scannerRef.current;
      scannerRef.current = null;
      if (scanner) {
        Promise.resolve()
          .then(() => scanner.stop())
          .catch(() => {})
          .then(() => scanner.clear?.())
          .catch(() => {});
      }
    };
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <Button variant="secondary" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-3">
        <div
          className={cx(
            "relative overflow-hidden rounded-xl border bg-slate-900",
            status === "found" ? "border-emerald-400" : "border-slate-800",
          )}
          style={{ minHeight: "15rem" }}
        >
          <div id={regionId.current} className="w-full [&_video]:w-full [&_video]:object-cover" />
          {status !== "scanning" && status !== "found" ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-slate-200">
              {status === "error" ? (
                <XCircle className="text-rose-400" size={28} />
              ) : (
                <QrCode className="animate-pulse text-slate-400" size={28} />
              )}
              <p className="text-xs text-slate-300">
                {status === "error" ? error : status === "starting" ? "Starting camera…" : "Camera off"}
              </p>
            </div>
          ) : null}
          {status === "found" ? (
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-emerald-500/90 px-3 py-2 text-xs font-semibold text-white">
              <CheckCircle2 size={16} /> {lastCode}
            </div>
          ) : null}
        </div>

        <p className="flex items-start gap-2 text-xs text-slate-500">
          <Camera size={14} className="mt-0.5 shrink-0" />
          {hint || "Point the camera at the QR code or barcode on the item label."}
        </p>
      </div>
    </Modal>
  );
};

export default CameraScanner;
