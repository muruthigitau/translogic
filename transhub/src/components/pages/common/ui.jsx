import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import useIsMobile from "@/hooks/useIsMobile";

export const cx = (...classes) => classes.filter(Boolean).join(" ");

const VARIANTS = {
  primary:
    "bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 text-white shadow-md shadow-purple-500/25 hover:brightness-110",
  secondary:
    "bg-white text-slate-700 border border-slate-200 hover:border-purple-300 hover:text-purple-700",
  danger: "bg-rose-600 text-white hover:bg-rose-700 shadow-sm shadow-rose-500/25",
  success:
    "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shadow-emerald-500/25",
  ghost: "bg-transparent text-slate-600 hover:bg-slate-100",
};

const SIZES = {
  sm: "px-2.5 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
};

export const Button = ({
  variant = "primary",
  size = "md",
  icon: Icon,
  className,
  children,
  ...props
}) => {
  const isMobile = useIsMobile();
  const labelText = typeof children === "string" ? children.trim() : "";
  // Secondary/danger actions with a single-word label (Prev, Next, Print,
  // Duplicate, Delete…) collapse to icon-only buttons on phones so action rows
  // stay on one line. Primary CTAs and multi-word actions keep their label.
  const iconOnly =
    isMobile &&
    Boolean(Icon) &&
    labelText.length > 0 &&
    !labelText.includes(" ") &&
    variant !== "primary" &&
    variant !== "success";

  return (
    <button
      type="button"
      title={props.title || (iconOnly ? labelText : undefined)}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50",
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        iconOnly && "!h-8 !w-8 !p-0",
        className,
      )}
      {...props}
    >
      {Icon ? <Icon size={size === "sm" ? 13 : 15} /> : null}
      {children ? (
        iconOnly ? <span className="sr-only">{children}</span> : children
      ) : null}
    </button>
  );
};

export const PageShell = ({ title, subtitle, actions, children }) => (
  <div className="mx-auto flex min-h-full w-full max-w-[1500px] flex-col">
    {(title || actions) && (
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-gray-50/95 backdrop-blur supports-[backdrop-filter]:bg-gray-50/80">
        <div className="flex flex-col gap-3 px-3 py-3 md:flex-row md:items-start md:justify-between md:px-6 md:py-4">
          <div className="min-w-0">
            {title ? (
              <h1
                className="truncate text-xl font-bold tracking-tight text-slate-800 md:text-2xl"
                title={typeof title === "string" ? title : undefined}
              >
                {title}
              </h1>
            ) : null}
            {subtitle ? (
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 md:text-sm">
                {subtitle}
              </div>
            ) : null}
          </div>
          {actions ? (
            <div className="flex w-full items-center gap-2 overflow-x-auto pb-1 [&>*]:shrink-0 md:w-auto md:flex-wrap md:justify-end md:overflow-visible md:pb-0">
              {actions}
            </div>
          ) : null}
        </div>
      </header>
    )}
    <div className="min-w-0 flex-1 px-3 py-3 md:px-6 md:py-4">{children}</div>
  </div>
);

export const Card = ({
  icon: Icon,
  title,
  description,
  actions,
  children,
  className,
}) => (
  <section
    className={cx(
      "min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm shadow-slate-200/50 md:p-5",
      className,
    )}
  >
    {(title || actions) && (
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-3">
          {Icon ? (
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
              <Icon size={16} />
            </span>
          ) : null}
          <div className="min-w-0">
            {title ? (
              <h2 className="break-words text-base font-bold text-slate-800">{title}</h2>
            ) : null}
            {description ? (
              <p className="mt-0.5 break-words text-xs text-slate-500">{description}</p>
            ) : null}
          </div>
        </div>
        {actions ? (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </div>
    )}
    <div className="min-w-0">{children}</div>
  </section>
);

export const Field = ({ label, required, hint, error, children, className }) => (
  <label className={cx("block min-w-0", className)}>
    {label ? (
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
        {required ? <span className="ml-0.5 text-rose-500">*</span> : null}
      </span>
    ) : null}
    {children}
    {error ? (
      <span className="mt-1 block text-xs text-rose-600">{error}</span>
    ) : hint ? (
      <span className="mt-1 block text-xs text-slate-400">{hint}</span>
    ) : null}
  </label>
);

export const CONTROL =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100 disabled:bg-slate-50 disabled:text-slate-500";

export const TextInput = ({ className, ...props }) => (
  <input className={cx(CONTROL, className)} {...props} />
);

export const Textarea = ({ className, rows = 3, ...props }) => (
  <textarea rows={rows} className={cx(CONTROL, className)} {...props} />
);

export const Select = ({ options = [], className, children, ...props }) => (
  <select className={cx(CONTROL, className)} {...props}>
    {children}
    {options.map((option) => {
      const value = typeof option === "string" ? option : option.value;
      const label = typeof option === "string" ? option : option.label;
      return (
        <option key={value} value={value}>
          {label}
        </option>
      );
    })}
  </select>
);

export const Checkbox = ({ label, className, ...props }) => (
  <label
    className={cx(
      "inline-flex cursor-pointer items-center gap-2 text-sm text-slate-600",
      className,
    )}
  >
    <input
      type="checkbox"
      className="h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-400"
      {...props}
    />
    {label}
  </label>
);



export const Tabs = ({ tabs, active, onChange, className }) => (
  <div
    className={cx(
      "mb-4 flex flex-wrap gap-1 rounded-xl bg-slate-100/80 p-1",
      className,
    )}
  >
    {tabs.map((tab) => (
      <button
        key={tab.key}
        type="button"
        onClick={() => onChange(tab.key)}
        className={cx(
          "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition",
          active === tab.key
            ? "bg-white text-purple-700 shadow-sm"
            : "text-slate-500 hover:text-slate-700",
        )}
      >
        {tab.label}
        {typeof tab.count === "number" ? (
          <span className="rounded-full bg-purple-100 px-1.5 text-[10px] font-bold text-purple-700">
            {tab.count}
          </span>
        ) : null}
      </button>
    ))}
  </div>
);

const TONES = {
  slate: "bg-slate-100 text-slate-600",
  purple: "bg-purple-100 text-purple-700",
  green: "bg-emerald-100 text-emerald-700",
  amber: "bg-amber-100 text-amber-700",
  rose: "bg-rose-100 text-rose-700",
  blue: "bg-sky-100 text-sky-700",
};

export const Badge = ({ children, tone = "slate", className }) => (
  <span
    className={cx(
      "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold",
      TONES[tone] || TONES.slate,
      className,
    )}
  >
    {children}
  </span>
);

export const Spinner = ({ label = "Loading" }) => (
  <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-500">
    <span className="h-5 w-5 animate-spin rounded-full border-2 border-purple-500 border-t-transparent" />
    {label}…
  </div>
);

export const EmptyState = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-12 text-center">
    <p className="text-sm font-semibold text-slate-700">{title}</p>
    {description ? (
      <p className="mt-1 max-w-md text-xs text-slate-500">{description}</p>
    ) : null}
    {action ? <div className="mt-4">{action}</div> : null}
  </div>
);



export const Modal = ({ open, title, onClose, children, footer, wide }) => {
	useEffect(() => {
		if (!open) return undefined;
		const onKey = (event) => {
			if (event.key === "Escape") onClose?.();
		};
		document.addEventListener("keydown", onKey);

		// Keep the page behind the dialog still while it is open.
		const scroller = document.getElementById("app-scroll");
		const previous = { body: document.body.style.overflow, app: scroller?.style.overflow };
		document.body.style.overflow = "hidden";
		if (scroller) scroller.style.overflow = "hidden";

		return () => {
			document.removeEventListener("keydown", onKey);
			document.body.style.overflow = previous.body || "";
			if (scroller) scroller.style.overflow = previous.app || "";
		};
	}, [open, onClose]);

	if (!open) return null;

	// Rendered in a portal so a `backdrop-blur`/transform ancestor can never
	// trap the fixed backdrop — the overlay always covers the whole viewport.
	return createPortal(
		<div
			className="mobile-fade-in fixed inset-0 z-[1300] flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-4"
			onMouseDown={(event) => {
				if (event.target === event.currentTarget) onClose?.();
			}}
		>
			<div
				role="dialog"
				aria-modal="true"
				aria-label={typeof title === "string" ? title : "Dialog"}
				className={cx(
					"mobile-safe-bottom mobile-sheet-up flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl",
					"sm:my-8 sm:max-h-[85vh] sm:rounded-2xl",
					wide ? "sm:max-w-4xl" : "sm:max-w-lg",
				)}
			>
				<div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
					<h3 className="truncate text-base font-bold text-slate-800">{title}</h3>
					<button
						type="button"
						onClick={onClose}
						aria-label="Close"
						className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
					>
						<X size={18} />
					</button>
				</div>
				<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
					{children}
				</div>
				{footer ? (
					<div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3">
						{footer}
					</div>
				) : null}
			</div>
		</div>,
		document.body,
	);
};

export const DataTable = ({ columns, rows, rowKey = "name", onRowClick, empty }) => {
  if (!rows?.length) {
    return empty || <EmptyState title="Nothing here yet" />;
  }
  return (
    <div className="w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-100 bg-white">
      <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
        <thead className="bg-slate-50/80">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cx(
                  "whitespace-nowrap px-3 py-2.5 text-[11px] font-bold uppercase tracking-wide text-slate-500",
                  column.align === "right" && "text-right",
                )}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {rows.map((row) => (
            <tr
              key={row[rowKey] || row.name}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cx(
                "transition",
                onRowClick
                  ? "cursor-pointer hover:bg-purple-50/50"
                  : "hover:bg-slate-50/60",
              )}
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={cx(
                    "max-w-[22rem] break-words px-3 py-2.5 align-middle text-slate-600",
                    column.align === "right" && "text-right",
                    column.className,
                  )}
                >
                  {column.render ? column.render(row) : row[column.key] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
