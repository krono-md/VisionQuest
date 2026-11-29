import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  CornerDownLeft,
  House,
  ListTodo,
  Plus,
  Search,
  UserRound,
} from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { dialogShellClass } from "@/components/dialog-kit";
import { useApp } from "@/context/app-context";
import { formatRange, todayISO } from "@/lib/date";
import { isTaskDone } from "@/lib/tasks";
import { cn } from "@/lib/utils";

export const OPEN_COMMAND_EVENT = "vq:open-command";

const PAGES = [
  { id: "dashboard", label: "Dashboard", hint: "Home", icon: House, to: "/dashboard" },
  { id: "quests", label: "Quests", hint: "Your board", icon: ListTodo, to: "/quests" },
  { id: "events", label: "Events", hint: "Plans and checklists", icon: CalendarDays, to: "/events" },
  { id: "profile", label: "Profile", hint: "Progress and settings", icon: UserRound, to: "/profile" },
];

const FREQUENCY_LABEL = {
  daily: "Daily",
  weekly: "Weekly",
  "one-time": "One-time",
};

export function CommandTrigger({ className }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_COMMAND_EVENT))}
      aria-label="Search"
      title="Search (Ctrl K)"
      className={cn(
        "relative grid size-11 shrink-0 place-items-center rounded-full text-[#F0E6D2] transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50",
        className
      )}
    >
      <Search className="size-[21px]" strokeWidth={1.7} />
    </button>
  );
}

export default function CommandPalette({ open, onOpenChange }) {
  const navigate = useNavigate();
  const { userTasks, userEvents } = useApp();
  const inputRef = useRef(null);
  const itemRefs = useRef(new Map());
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = (value) => !q || value.toLowerCase().includes(q);

    const pageItems = PAGES.filter(
      (page) => matches(page.label) || matches(page.hint)
    ).map((page) => ({
      ...page,
      key: `page-${page.id}`,
      run: () => navigate(page.to),
    }));

    if (!q) {
      return [
        { label: "Jump to", items: pageItems },
        {
          label: "Quick actions",
          items: [
            {
              key: "new-quest",
              label: "New quest",
              hint: "Add a quest",
              icon: Plus,
              run: () => navigate("/quests?new=quest"),
            },
            {
              key: "new-event",
              label: "New event",
              hint: "Add an event",
              icon: Plus,
              run: () => navigate("/events?new=event"),
            },
          ],
        },
      ].filter((group) => group.items.length > 0);
    }

    const today = todayISO();
    const taskItems = userTasks
      .filter((task) => matches(task.title) || matches(task.description ?? ""))
      .slice(0, 6)
      .map((task) => {
        const done = isTaskDone(task, today);
        return {
          key: `task-${task.id}`,
          label: task.title,
          hint: `${FREQUENCY_LABEL[task.frequency] || "Quest"}${
            done ? " · Done" : ""
          }`,
          icon: done ? Check : ListTodo,
          run: () => navigate(`/quests?quest=${encodeURIComponent(task.id)}`),
        };
      });

    const eventItems = userEvents
      .filter(
        (event) =>
          matches(event.title) ||
          matches(event.description ?? "") ||
          matches(event.location ?? "")
      )
      .slice(0, 4)
      .map((event) => ({
        key: `event-${event.id}`,
        label: event.title,
        hint: formatRange(event.startDate, event.endDate) || "Event",
        icon: CalendarDays,
        run: () => navigate(`/events?event=${encodeURIComponent(event.id)}`),
      }));

    return [
      { label: "Pages", items: pageItems },
      { label: "Quests", items: taskItems },
      { label: "Events", items: eventItems },
    ].filter((group) => group.items.length > 0);
  }, [query, navigate, userTasks, userEvents]);

  const items = useMemo(() => groups.flatMap((group) => group.items), [groups]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (activeIndex >= items.length) setActiveIndex(0);
  }, [activeIndex, items.length]);

  useEffect(() => {
    if (!open) return;
    itemRefs.current.get(items[activeIndex]?.key)?.scrollIntoView({
      block: "nearest",
    });
  }, [activeIndex, items, open]);

  function choose(item) {
    if (!item) return;
    onOpenChange(false);
    item.run();
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, Math.max(0, items.length - 1)));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(0, index - 1));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      choose(items[activeIndex]);
    }
  }

  const activeItem = items[activeIndex];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        onKeyDown={handleKeyDown}
        className={cn(
          dialogShellClass,
          "max-h-[calc(100svh-2rem)] gap-0 overflow-hidden p-0 sm:max-w-[28rem]"
        )}
      >
        <DialogTitle className="sr-only">Search VisionQuest</DialogTitle>
        <DialogDescription className="sr-only">
          Search quests, events, and pages, or jump to a quick action.
        </DialogDescription>

        <div className="flex items-center gap-3 border-b border-white/[0.07] px-4">
          <Search className="size-[18px] shrink-0 text-[#8F8574]" strokeWidth={1.8} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search quests, events, pages"
            aria-label="Search"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-results"
            aria-autocomplete="list"
            aria-activedescendant={
              activeItem ? `command-${activeItem.key}` : undefined
            }
            className="h-14 min-w-0 flex-1 bg-transparent text-[0.95rem] text-[#F7EFDD] outline-none placeholder:text-[#6E6555]"
          />
          <kbd className="hidden shrink-0 rounded-md border border-white/10 px-1.5 py-0.5 text-[0.58rem] font-medium text-[#8F8574] sm:block">
            Esc
          </kbd>
        </div>

        <div
          id="command-results"
          role="listbox"
          aria-label="Search results"
          className="max-h-[min(27rem,58svh)] overflow-y-auto overscroll-contain p-2"
        >
          {items.length === 0 ? (
            <p className="px-3 py-10 text-center text-[0.8rem] text-[#8F8574]">
              Nothing matches “{query}”.
            </p>
          ) : (
            groups.map((group) => (
              <div key={group.label} className="pb-1 last:pb-0">
                <p className="px-2 pb-1 pt-2 text-[0.55rem] font-semibold uppercase tracking-[0.18em] text-[#6E6555]">
                  {group.label}
                </p>

                {group.items.map((item) => {
                  const index = items.indexOf(item);
                  const active = index === activeIndex;
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.key}
                      ref={(node) => {
                        if (node) itemRefs.current.set(item.key, node);
                        else itemRefs.current.delete(item.key);
                      }}
                      id={`command-${item.key}`}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => choose(item)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors focus-visible:outline-none",
                        active
                          ? "bg-[#E9B84A]/10 text-[#F7EFDD]"
                          : "text-[#D8CDB6] hover:bg-white/[0.04]"
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-8 shrink-0 place-items-center rounded-lg border",
                          active
                            ? "border-[#E9B84A]/30 bg-[#E9B84A]/10 text-[#E9C46A]"
                            : "border-white/[0.08] bg-white/[0.025] text-[#8F8574]"
                        )}
                      >
                        <Icon className="size-3.5" strokeWidth={1.9} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.84rem] font-medium">
                          {item.label}
                        </span>
                        {item.hint && (
                          <span className="mt-0.5 block truncate text-[0.66rem] text-[#7E7463]">
                            {item.hint}
                          </span>
                        )}
                      </span>
                      {active && (
                        <CornerDownLeft
                          className="size-3.5 shrink-0 text-[#C9A85B]"
                          strokeWidth={1.8}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] px-3 py-2 text-[0.6rem] text-[#6E6555]">
          <span className="flex items-center gap-1.5">
            <span className="flex items-center gap-0.5">
              <ArrowUp className="size-3" strokeWidth={1.8} />
              <ArrowDown className="size-3" strokeWidth={1.8} />
            </span>
            navigate
          </span>
          <span className="flex items-center gap-1.5">
            <CornerDownLeft className="size-3" strokeWidth={1.8} />
            open
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
