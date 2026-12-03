import useAppLogo from "@/hooks/useAppLogo";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { ChevronRight, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import MobileSheet from "./MobileSheet";
import { CREATABLE_MODULES } from "./navConfig";

/**
 * Quick create sheet – the fastest path to a new record on a phone. Opens
 * straight from the raised centre button of the tab bar.
 */
const MobileQuickCreate = ({ open, onClose }) => {
  const logoUrl = useAppLogo();

  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title="Create new"
      description="Pick what you want to add"
      footer={
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <img src={logoUrl} alt="" className="h-5 w-auto object-contain" />
          New records open in the standard form, optimised for your screen.
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        {CREATABLE_MODULES.map((module) => (
          <Link
            key={module.label}
            to={module.createTo}
            onClick={onClose}
            className="group flex flex-col gap-2 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm shadow-slate-200/50 transition-all active:scale-[0.98] active:bg-slate-50"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 text-white shadow-sm shadow-purple-500/25">
              <FontAwesomeIcon icon={module.icon} className="text-[13px]" />
            </span>
            <span className="flex items-center gap-1 text-xs font-semibold text-slate-800">
              <span className="min-w-0 flex-1 truncate">{module.label}</span>
              <ChevronRight
                size={13}
                className="text-slate-300 group-active:text-purple-400"
              />
            </span>
          </Link>
        ))}
      </div>

      <Link
        to="/"
        onClick={onClose}
        className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-dashed border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 active:bg-slate-50"
      >
        <span className="flex items-center gap-2">
          <Plus size={14} className="text-purple-500" />
          Browse all modules
        </span>
        <ChevronRight size={14} className="text-slate-300" />
      </Link>
    </MobileSheet>
  );
};

export default MobileQuickCreate;

