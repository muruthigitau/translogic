import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { Tabs } from "./ui";

/**
 * Detail page shell that borrows the /app/:doctype/:id layout: gradient
 * banner, floating white header card, tabbed content, right sidebar and an
 * activity/comments section below the main form.
 */
const DetailShell = ({
  title,
  badges,
  actions,
  tabs,
  activeTab,
  onTabChange,
  backLink,
  children,
  sidebar,
  activity,
}) => (
  <div className="min-h-full w-full bg-slate-50/60 pb-8 md:pb-6">
    <div className="relative mx-3 mt-3 hidden h-24 rounded-2xl bg-gradient-to-tl from-purple-700 via-fuchsia-600 to-pink-500 shadow-lg shadow-purple-500/20 md:mx-6 md:mt-4 md:block">
      {backLink ? (
        <Link
          to={backLink}
          className="absolute left-3 top-3 hidden items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur transition-colors hover:bg-white/25 md:inline-flex md:left-4 md:top-4"
        >
          <ChevronLeft size={13} /> Back
        </Link>
      ) : null}
      {typeof title === "string" && title ? (
        <div className="absolute bottom-2 left-4 hidden max-w-[60%] truncate text-[11px] font-medium text-white/80 md:block">
          {title}
        </div>
      ) : null}
    </div>

    <div className="relative z-10 mx-3 mt-2 rounded-2xl border border-white/70 bg-white/95 shadow-xl shadow-slate-300/30 backdrop-blur md:-mt-12 md:mx-8">
      <div className="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-start md:justify-between md:px-5 md:py-4">
        <div className="min-w-0">
          <h1
            className="hidden truncate text-xl font-bold tracking-tight text-slate-900 md:block md:text-2xl"
            title={typeof title === "string" ? title : undefined}
          >
            {title}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {badges}
          </div>
        </div>
        {actions ? (
          <div className="flex w-full items-center gap-2 overflow-x-auto pb-1 [&>*]:shrink-0 md:w-auto md:flex-wrap md:justify-end md:overflow-visible md:pb-0">
            {actions}
          </div>
        ) : null}
      </div>

      {tabs?.length ? (
        <div className="border-t border-slate-100 px-3 py-2 md:px-4">
          <Tabs
            tabs={tabs}
            active={activeTab}
            onChange={onTabChange}
            className="!mb-0"
          />
        </div>
      ) : null}
    </div>

    <div className="mx-auto flex w-full flex-col gap-4 px-3 py-4 md:px-6 md:py-5 lg:flex-row">
      <div className="min-w-0 flex-1 space-y-4">
        {children}
        {activity}
      </div>
      {sidebar ? (
        <div className="w-full shrink-0 lg:sticky lg:top-2 lg:h-[calc(100dvh-1rem)] lg:w-96">
          {sidebar}
        </div>
      ) : null}
    </div>
  </div>
);

export default DetailShell;
