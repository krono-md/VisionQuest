import { useEffect, useRef, useState } from "react";
import { Briefcase, Calendar, Home, Plus, User, X } from "lucide-react";

const NAV_ITEMS = [
  { id: "home", label: "Home", Icon: Home },
  { id: "quests", label: "Quests", Icon: Briefcase },
  { id: "events", label: "Events", Icon: Calendar },
  { id: "profile", label: "Profile", Icon: User },
];

export default function AppShell({
  active = "home",
  onNavigate,
  onAdd,
  addLabel = "Add",
  addActions = [],
  children,
}) {
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const addButtonRef = useRef(null);
  const addMenuRef = useRef(null);
  const quickAddActions = (Array.isArray(addActions) ? addActions : []).filter(
    (action) => action && typeof action.onSelect === "function"
  );
  const hasMenu = quickAddActions.length > 1;
  const hasAdd = quickAddActions.length > 0 || typeof onAdd === "function";
  const addButtonLabel = addMenuOpen
    ? "Close quick add"
    : hasMenu
      ? "Add new"
      : addLabel;

  useEffect(() => {
    const { body, documentElement } = document;
    const prevBody = body.style.backgroundColor;
    const prevHtml = documentElement.style.backgroundColor;
    const prevScheme = documentElement.style.colorScheme;

    body.style.backgroundColor = "#0A0703";
    documentElement.style.backgroundColor = "#0A0703";
    documentElement.style.colorScheme = "dark";

    return () => {
      body.style.backgroundColor = prevBody;
      documentElement.style.backgroundColor = prevHtml;
      documentElement.style.colorScheme = prevScheme;
    };
  }, []);

  useEffect(() => {
    if (!addMenuOpen) return;

    function handlePointerDown(event) {
      if (
        addButtonRef.current?.contains(event.target) ||
        addMenuRef.current?.contains(event.target)
      ) {
        return;
      }

      setAddMenuOpen(false);
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") setAddMenuOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [addMenuOpen]);

  function handleAddClick() {
    if (hasMenu) {
      setAddMenuOpen((open) => !open);
      return;
    }

    if (quickAddActions.length === 1) {
      quickAddActions[0].onSelect();
      return;
    }

    onAdd?.();
  }

  function chooseAddAction(action) {
    setAddMenuOpen(false);
    action.onSelect();
  }

  return (
    <div
      className="relative min-h-svh overflow-x-hidden bg-[#0A0703] text-[#F6EEDC]"
      style={{ colorScheme: "dark" }}
    >
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, #0C0804 0%, #090603 52%, #050302 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 112% 46% at 50% 26%, rgba(214,150,24,0.15) 0%, rgba(214,150,24,0.04) 54%, transparent 76%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 125% 38% at 50% 62%, rgba(214,150,24,0.1) 0%, rgba(214,150,24,0.02) 56%, transparent 78%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 95% 70% at 50% 40%, transparent 48%, rgba(0,0,0,0.48) 100%)",
          }}
        />
        <div className="absolute inset-0 bg-noise opacity-[0.02]" />
      </div>

      <main className="relative z-10 mx-auto w-full max-w-md px-5 pb-36 pt-7 sm:px-6 sm:pt-9">
        {children}
      </main>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(1.1rem,env(safe-area-inset-bottom))]"
      >
        <div className="flex items-center justify-center gap-2.5">
          <div className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#100D09]/90 p-1.5 shadow-[0_20px_45px_-20px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,244,205,0.05)] backdrop-blur-2xl">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const isActive = active === id;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate?.(id)}
                  aria-label={label}
                  aria-current={isActive ? "page" : undefined}
                  className={`grid size-11 place-items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50 ${
                    isActive
                      ? "bg-[#F6EEDC]/10 text-[#F7EFDD] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                      : "text-[#857C6C] hover:bg-white/[0.04] hover:text-[#D8CDB6]"
                  }`}
                >
                  <Icon className="size-[21px]" strokeWidth={1.75} />
                </button>
              );
            })}
          </div>

          {hasAdd && (
            <div className="relative">
              <button
                ref={addButtonRef}
                type="button"
                onClick={handleAddClick}
                aria-label={addButtonLabel}
                aria-expanded={hasMenu ? addMenuOpen : undefined}
                aria-controls={hasMenu && addMenuOpen ? "quick-add-menu" : undefined}
                className={`grid size-[3.25rem] shrink-0 place-items-center rounded-full border transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0703] ${
                  addMenuOpen
                    ? "border-[#E9B84A]/45 bg-[#17110A] text-[#F2C75C] shadow-[0_0_30px_-8px_rgba(233,184,74,0.35)]"
                    : "border-white/10 bg-[#0E0B07] text-[#F4ECDD] shadow-[0_18px_36px_-12px_rgba(0,0,0,0.95)] hover:border-white/20 hover:text-white"
                }`}
              >
                {addMenuOpen ? (
                  <X className="size-5" strokeWidth={1.8} />
                ) : (
                  <Plus className="size-[22px]" strokeWidth={1.8} />
                )}
              </button>

              {hasMenu && addMenuOpen && (
                <div
                  ref={addMenuRef}
                  id="quick-add-menu"
                  role="group"
                  aria-label="Quick add"
                  className="absolute bottom-[calc(100%+0.85rem)] right-0 w-[min(17.5rem,calc(100vw-2rem))] origin-bottom-right animate-in fade-in-0 slide-in-from-bottom-3 zoom-in-95 rounded-[1.65rem] border border-white/[0.09] bg-[#14100B]/95 p-2.5 shadow-[0_28px_70px_-16px_rgba(0,0,0,0.98),inset_0_1px_0_rgba(255,244,205,0.06)] backdrop-blur-2xl duration-200"
                >
                  <div className="flex items-baseline justify-between px-2 pb-2.5 pt-1">
                    <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[#9B8F7A]">
                      Quick add
                    </p>
                    <p className="text-[0.62rem] text-[#6F6555]">Choose one</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {quickAddActions.map((action) => {
                      const { id, label, Icon } = action;

                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => chooseAddAction(action)}
                          className="group flex min-h-[5.7rem] flex-col items-center justify-center gap-2.5 rounded-[1.2rem] border border-white/[0.05] bg-white/[0.045] px-2 py-3 text-center transition-colors hover:border-[#E9B84A]/30 hover:bg-white/[0.065] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
                        >
                          <span className="grid size-10 place-items-center rounded-[0.9rem] bg-[#E9B84A]/10 text-[#E9C46A] transition-colors group-hover:bg-[#E9B84A]/15">
                            <Icon className="size-[1.1rem]" strokeWidth={1.8} />
                          </span>
                          <span className="text-[0.73rem] font-semibold tracking-[-0.01em] text-[#F0E6D2]">
                            {label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </nav>
    </div>
  );
}
