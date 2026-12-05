import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Calendar, Home, ListChecks, Plus, User, X } from "lucide-react";

import CommandPalette, { OPEN_COMMAND_EVENT } from "@/components/command-palette";

const NAV_ITEMS = [
  { id: "home", label: "Home", Icon: Home },
  { id: "quests", label: "Quests", Icon: ListChecks },
  { id: "events", label: "Events", Icon: Calendar },
  { id: "profile", label: "Profile", Icon: User },
];

let hasPlayedNavIntro = false;

export default function AppShell({
  active = "home",
  onNavigate,
  onAdd,
  addLabel = "Add",
  addActions = [],
  children,
}) {
  const { pathname } = useLocation();
  const [playNavIntro] = useState(() => !hasPlayedNavIntro);
  const [addMenuPhase, setAddMenuPhase] = useState("closed");
  const [commandOpen, setCommandOpen] = useState(false);
  const addButtonRef = useRef(null);
  const addMenuRef = useRef(null);
  const firstAddActionRef = useRef(null);
  const quickAddActions = (Array.isArray(addActions) ? addActions : []).filter(
    (action) => action && typeof action.onSelect === "function"
  );
  const hasMenu = quickAddActions.length > 1;
  const hasAdd = quickAddActions.length > 0 || typeof onAdd === "function";
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === active)
  );
  const addMenuOpen = addMenuPhase === "open";
  const addMenuMounted = addMenuPhase !== "closed";
  const addMenuClosing = addMenuPhase === "closing";
  const addButtonLabel = addMenuOpen
    ? "Close quick add"
    : hasMenu
      ? "Add new"
      : addLabel;

  useEffect(() => {
    hasPlayedNavIntro = true;
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen(true);
      }
    }

    function handleOpen() {
      setCommandOpen(true);
    }

    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener(OPEN_COMMAND_EVENT, handleOpen);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener(OPEN_COMMAND_EVENT, handleOpen);
    };
  }, []);

  useEffect(() => {
    setAddMenuPhase("closed");
  }, [pathname]);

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
    if (addMenuPhase !== "closing") return;

    const timer = window.setTimeout(() => setAddMenuPhase("closed"), 170);

    return () => window.clearTimeout(timer);
  }, [addMenuPhase]);

  useEffect(() => {
    if (!addMenuOpen) return undefined;

    const frame = window.requestAnimationFrame(() => {
      firstAddActionRef.current?.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [addMenuOpen]);

  useEffect(() => {
    if (!addMenuOpen) return;

    function handlePointerDown(event) {
      if (
        addButtonRef.current?.contains(event.target) ||
        addMenuRef.current?.contains(event.target)
      ) {
        return;
      }

      closeAddMenu();
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") closeAddMenu();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [addMenuOpen]);

  function closeAddMenu() {
    setAddMenuPhase((phase) => (phase === "open" ? "closing" : phase));
    addButtonRef.current?.focus({ preventScroll: true });
  }

  function handleAddClick() {
    if (hasMenu) {
      if (addMenuOpen) {
        closeAddMenu();
      } else {
        setAddMenuPhase("open");
      }
      return;
    }

    if (quickAddActions.length === 1) {
      quickAddActions[0].onSelect();
      return;
    }

    onAdd?.();
  }

  function chooseAddAction(action) {
    closeAddMenu();
    action.onSelect();
  }

  function handleMenuKeyDown(event) {
    if (event.key !== "Tab") return;

    const actions = [...(addMenuRef.current?.querySelectorAll("button") ?? [])];
    if (actions.length < 2) return;

    const first = actions[0];
    const last = actions[actions.length - 1];
    const current = document.activeElement;

    if (event.shiftKey && current === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && current === last) {
      event.preventDefault();
      first.focus();
    }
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
        {NAV_ITEMS.map(({ id }) => (
          <div
            key={id}
            aria-hidden
            className={`vq-aura vq-aura-${id}${active === id ? " is-active" : ""}`}
          />
        ))}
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
          <div
            className={`${playNavIntro ? "vq-nav-pill-in" : ""} flex items-center rounded-full border border-white/[0.08] bg-[#100D09]/90 p-1.5 shadow-[0_20px_45px_-20px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,244,205,0.05)] backdrop-blur-2xl`}
          >
            <div className="relative flex items-center gap-1">
              <span
                aria-hidden
                className="pointer-events-none absolute left-0 top-0 size-11 transition-transform duration-[450ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ transform: `translate3d(${activeIndex * 48}px, 0, 0)` }}
              >
                <span
                  className={`${playNavIntro ? "vq-indicator-in" : ""} absolute inset-0 rounded-full bg-[#F6EEDC]/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_8px_18px_-12px_rgba(0,0,0,0.8)]`}
                />
              </span>

              {NAV_ITEMS.map(({ id, label, Icon }) => {
                const isActive = active === id;

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onNavigate?.(id)}
                    aria-label={label}
                    aria-current={isActive ? "page" : undefined}
                    className={`group relative z-10 grid size-11 place-items-center rounded-full transition-[transform,color] duration-300 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50 ${
                      isActive
                        ? "text-[#F7EFDD]"
                        : "text-[#857C6C] hover:text-[#D8CDB6]"
                    }`}
                  >
                    <Icon
                      className={`size-[21px] transition-transform duration-300 ease-out ${
                        isActive
                          ? "scale-105"
                          : "group-hover:-translate-y-0.5 group-hover:scale-105"
                      }`}
                      strokeWidth={1.75}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {hasAdd && (
            <div className={`${playNavIntro ? "vq-nav-add-in" : ""} relative`}>
              <button
                ref={addButtonRef}
                type="button"
                onClick={handleAddClick}
                aria-label={addButtonLabel}
                aria-expanded={hasMenu ? addMenuOpen : undefined}
                aria-controls={hasMenu && addMenuOpen ? "quick-add-menu" : undefined}
                data-open={addMenuOpen ? "true" : "false"}
                className="vq-add-orb vq-gold-orb grid size-[3.25rem] shrink-0 place-items-center rounded-full transition-[transform,box-shadow,filter] duration-300 ease-out hover:-translate-y-0.5 active:scale-90 focus-visible:outline-none"
              >
                {addMenuOpen ? (
                  <X className="vq-icon-in size-5" strokeWidth={1.8} />
                ) : (
                  <Plus
                    className={`${playNavIntro || addMenuMounted ? "vq-icon-in" : ""} size-[22px]`}
                    strokeWidth={1.8}
                  />
                )}
              </button>

              {hasMenu && addMenuMounted && (
                <div
                  ref={addMenuRef}
                  id="quick-add-menu"
                  role="group"
                  aria-label="Quick add"
                  aria-hidden={addMenuClosing || undefined}
                  onKeyDown={handleMenuKeyDown}
                  className={`absolute bottom-[calc(100%+0.85rem)] right-0 w-[min(17.5rem,calc(100vw-2rem))] origin-bottom-right rounded-[1.65rem] border border-white/[0.09] bg-[#14100B]/95 p-2.5 shadow-[0_28px_70px_-16px_rgba(0,0,0,0.98),inset_0_1px_0_rgba(255,244,205,0.06)] backdrop-blur-2xl ${
                    addMenuClosing ? "vq-menu-out pointer-events-none" : "vq-menu-in"
                  }`}
                >
                  <div className="vq-menu-header px-2 pb-2.5 pt-1">
                    <p className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-[#9B8F7A]">
                      Quick add
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {quickAddActions.map((action, index) => {
                      const { id, label, Icon } = action;

                      return (
                        <button
                          key={id}
                          ref={index === 0 ? firstAddActionRef : undefined}
                          type="button"
                          onClick={() => chooseAddAction(action)}
                          style={{ animationDelay: `${70 + index * 55}ms` }}
                          className="vq-menu-item group flex min-h-[5.7rem] flex-col items-center justify-center gap-2.5 rounded-[1.2rem] border border-white/[0.05] bg-white/[0.045] px-2 py-3 text-center transition-[transform,background-color,border-color,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-[#E9B84A]/30 hover:bg-white/[0.065] hover:shadow-[0_12px_26px_-18px_rgba(0,0,0,0.9)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
                        >
                          <span className="grid size-10 place-items-center rounded-[0.9rem] bg-[#E9B84A]/10 text-[#E9C46A] transition-[transform,background-color] duration-300 group-hover:scale-105 group-hover:bg-[#E9B84A]/15">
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

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  );
}
