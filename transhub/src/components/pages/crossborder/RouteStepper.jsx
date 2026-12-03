import { ArrowRight, Check, Clock, MapPin, PackageCheck, PackageOpen, Play, Square } from "lucide-react";
import { Button, cx } from "@/components/pages/common/ui";

const STEP_ICON = { Loading: PackageOpen, Offloading: PackageCheck };

const StepDot = ({ step, index }) => {
  if (step.status === "Completed") {
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm shadow-emerald-500/30">
        <Check size={16} />
      </span>
    );
  }
  if (step.status === "In Progress") {
    return (
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-600 text-xs font-bold text-white shadow-sm shadow-purple-500/40">
        <span className="absolute inset-0 animate-ping rounded-full bg-purple-400/40" />
        {index + 1}
      </span>
    );
  }
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-slate-300 bg-white text-xs font-bold text-slate-400">
      {index + 1}
    </span>
  );
};

/**
 * Loading / offloading timeline.
 *
 * Only one step may run at a time: the server rejects a second start, and the
 * buttons below are disabled to make that obvious before clicking.
 */
const RouteStepper = ({ steps = [], busy = false, readOnly = false, onStart, onEnd }) => {
  if (!steps.length) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-3 py-4 text-center text-xs text-slate-500">
        Pick a loading point and a destination to build the journey steps.
      </p>
    );
  }

  const running = steps.some((step) => step.status === "In Progress");

  return (
    <ol className="space-y-2">
      {steps.map((step, index) => {
        const Icon = STEP_ICON[step.type] || MapPin;
        const isRunning = step.status === "In Progress";
        const isDone = step.status === "Completed";
        const canStart = !running && step.action === "start" && !isDone;
        const canEnd = isRunning;

        return (
          <li
            key={step.name}
            className={cx(
              "flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors",
              isRunning
                ? "border-purple-200 bg-purple-50/60"
                : isDone
                  ? "border-emerald-100 bg-emerald-50/40"
                  : "border-slate-100 bg-white",
            )}
          >
            <StepDot step={step} index={index} />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Icon size={13} className="text-slate-500" />
                <span className="text-sm font-semibold text-slate-800">{step.type}</span>
                <ArrowRight size={11} className="text-slate-300" />
                <span className="text-sm text-slate-600">{step.location || "—"}</span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <span
                  className={cx(
                    "font-semibold",
                    isRunning ? "text-purple-700" : isDone ? "text-emerald-700" : "text-slate-400",
                  )}
                >
                  {step.status}
                </span>
                {step.actual_date ? <span>· {step.actual_date}</span> : null}
                {step.start_time ? (
                  <span className="inline-flex items-center gap-1">
                    <Clock size={10} /> {step.start_time}
                    {step.end_time ? ` → ${step.end_time}` : ""}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {canStart ? (
                <Button
                  size="sm"
                  icon={Play}
                  disabled={busy || readOnly}
                  onClick={() => onStart?.(step)}
                >
                  Start {step.type.toLowerCase()}
                </Button>
              ) : null}
              {canEnd ? (
                <Button
                  size="sm"
                  variant="success"
                  icon={Square}
                  disabled={busy || readOnly}
                  onClick={() => onEnd?.(step)}
                >
                  End {step.type.toLowerCase()}
                </Button>
              ) : null}
              {isDone ? <span className="text-[11px] font-semibold text-emerald-600">Done</span> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
};

export default RouteStepper;
