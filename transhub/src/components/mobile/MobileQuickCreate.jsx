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
      <div className="grid grid-cols-3 gap-2">
        {CREATABLE_MODULES.map((module) => (
          <Link
            key={module.label}
            to={module.createTo}
            onClick={onClose}
            className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl border border-slate-100 bg-white px-1.5 py-2.5 text-center shadow-sm shadow-slate-200/50 transition-all active:scale-[0.97] active:bg-slate-50"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 text-white shadow-sm shadow-purple-500/25">
              <FontAwesomeIcon icon={module.icon} className="text-[12px]" />
            </span>
            <span className="line-clamp-2 w-full text-[10px] font-semibold leading-tight text-slate-800">
              {module.label}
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

