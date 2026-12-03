import { useState } from "react";
import MobileAppBar from "./MobileAppBar";
import MobileDrawer from "./MobileDrawer";
import MobileQuickCreate from "./MobileQuickCreate";
import MobileTabBar from "./MobileTabBar";

/**
 * Chrome for phone sized viewports: sticky app bar, scrollable content area,
 * bottom tab bar plus the drawer / quick create overlays.
 */
const MobileLayout = ({ children }) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const closeDrawer = () => setDrawerOpen(false);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-slate-50">
      <MobileAppBar onOpenMenu={() => setDrawerOpen(true)} />

      {children}

      {/* Reserves the space occupied by the fixed tab bar so content never
          scrolls underneath it. */}
      <div aria-hidden="true" className="shrink-0">
        <div className="mobile-safe-bottom h-16" />
      </div>

      <MobileTabBar
        onOpenMenu={() => setDrawerOpen(true)}
        onCreate={() => setCreateOpen(true)}
      />

      <MobileDrawer open={drawerOpen} onClose={closeDrawer} />
      <MobileQuickCreate
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </div>
  );
};

export default MobileLayout;
