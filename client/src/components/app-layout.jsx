import { useCallback, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import AppShell from "@/components/app-shell";
import { ShellAddContext } from "@/context/shell-context";

const ROUTE_IDS = {
  "/dashboard": "home",
  "/quests": "quests",
  "/events": "events",
  "/profile": "profile",
};

export default function AppLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [addConfig, setAddConfig] = useState(null);

  const handleNavigate = useCallback(
    (id) => {
      const target = id === "home" ? "/dashboard" : `/${id}`;

      if (target === pathname) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      navigate(target);
    },
    [navigate, pathname]
  );

  return (
    <ShellAddContext.Provider value={setAddConfig}>
      <AppShell
        active={pathname.startsWith("/events") ? "events" : ROUTE_IDS[pathname] ?? "home"}
        onNavigate={handleNavigate}
        addLabel={addConfig?.addLabel}
        onAdd={addConfig?.onAdd}
        addActions={addConfig?.addActions}
      >
        <div key={pathname} className="vq-module-in">
          <Outlet />
        </div>
      </AppShell>
    </ShellAddContext.Provider>
  );
}
