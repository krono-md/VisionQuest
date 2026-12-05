import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

import { FieldLabel } from "@/components/dialog-kit";
import { cn } from "@/lib/utils";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

function parseISO(iso) {
  if (!iso) return null;
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day, 12);
}

function toISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function viewFor(iso) {
  const date = parseISO(iso) ?? new Date();
  return { year: date.getFullYear(), month: date.getMonth() };
}

function shiftMonth(view, delta) {
  const date = new Date(view.year, view.month + delta, 1, 12);
  return { year: date.getFullYear(), month: date.getMonth() };
}

function buildGrid(view) {
  const first = new Date(view.year, view.month, 1, 12);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(view.year, view.month, 1 - offset, 12);
  const today = toISO(new Date());

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);

    return {
      iso: toISO(date),
      day: date.getDate(),
      inMonth: date.getMonth() === view.month,
      today: toISO(date) === today,
      label: date.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    };
  });
}

function formatFieldDate(iso) {
  const date = parseISO(iso);
  if (!date) return "";

  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

export default function DateField({
  id,
  label,
  value,
  onChange,
  placeholder = "Pick a date",
  optional = false,
  min = null,
  clearable = true,
  invalid = false,
  describedBy,
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => viewFor(value));
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  const labelId = `${id}-label`;
  const panelId = `${id}-calendar`;

  useEffect(() => {
    if (!open) return;

    setView(viewFor(value));

    function handlePointerDown(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown, true);

    const frame = requestAnimationFrame(() => {
      const root = rootRef.current;
      const scroller = root?.closest('[data-slot="dialog-content"]');
      if (!root || !scroller) return;

      const rootRect = root.getBoundingClientRect();
      const scrollerRect = scroller.getBoundingClientRect();
      const footerSpace = 16;
      const overBottom = rootRect.bottom - (scrollerRect.bottom - footerSpace);

      if (overBottom > 0) {
        scroller.scrollTo({
          top: scroller.scrollTop + overBottom,
          behavior: "smooth",
        });
      }
    });

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [open, value]);

  const grid = useMemo(() => buildGrid(view), [view]);
  const today = toISO(new Date());

  function select(iso) {
    onChange(iso);
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }

  return (
    <div ref={rootRef} className="min-w-0">
      <FieldLabel optional={optional}>
        <span id={labelId}>{label}</span>
      </FieldLabel>

      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        aria-labelledby={labelId}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "flex h-12 w-full items-center gap-3 rounded-2xl border bg-[#0B0804]/70 px-4 text-left shadow-[inset_0_1px_0_rgba(255,244,205,0.04)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/25",
          open
            ? "border-[#E9B84A]/45 bg-[#0B0804]"
            : "border-white/[0.08] hover:border-white/15"
        )}
      >
        <CalendarDays
          className="size-[17px] shrink-0 text-[#C9A85B]"
          strokeWidth={1.8}
          aria-hidden
        />
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-[0.9rem]",
            value ? "text-[#F2E9D7]" : "text-[#8F8574]"
          )}
        >
          {value ? formatFieldDate(value) : placeholder}
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 shrink-0 text-[#8F8574] transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={`${label} calendar`}
          className="vq-calendar-in mt-2 rounded-2xl border border-[#E9B84A]/20 bg-[#0B0804]/95 p-3 shadow-[0_22px_45px_-28px_rgba(0,0,0,0.95)]"
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setView((current) => shiftMonth(current, -1))}
              aria-label="Previous month"
              className="grid size-11 place-items-center rounded-full text-[#A99D88] transition-colors hover:bg-white/[0.06] hover:text-[#F7EFDD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40"
            >
              <ChevronLeft className="size-4" strokeWidth={2} />
            </button>

            <p className="text-[0.78rem] font-medium tracking-wide text-[#E9DDC6]">
              {MONTHS[view.month]}{" "}
              <span className="text-[#8F8574]">{view.year}</span>
            </p>

            <button
              type="button"
              onClick={() => setView((current) => shiftMonth(current, 1))}
              aria-label="Next month"
              className="grid size-11 place-items-center rounded-full text-[#A99D88] transition-colors hover:bg-white/[0.06] hover:text-[#F7EFDD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40"
            >
              <ChevronRight className="size-4" strokeWidth={2} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1" aria-hidden>
            {WEEKDAYS.map((weekday, index) => (
              <span
                key={`${weekday}-${index}`}
                className="grid h-6 place-items-center text-[0.625rem] font-semibold uppercase tracking-[0.08em] text-[#8F8574]"
              >
                {weekday}
              </span>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {grid.map((day) => {
              const selected = day.iso === value;
              const disabled = Boolean(min && day.iso < min);

              return (
                <button
                  key={day.iso}
                  type="button"
                  disabled={disabled}
                  onClick={() => select(day.iso)}
                  aria-label={day.label}
                  aria-pressed={selected}
                  className={cn(
                    "grid aspect-square w-full place-items-center rounded-[0.7rem] text-[0.8rem] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50",
                    selected
                      ? "bg-[linear-gradient(180deg,#F7DC97_0%,#E3B446_55%,#C9941D_100%)] font-semibold text-[#241804] shadow-[0_6px_16px_-8px_rgba(233,184,74,0.85)]"
                      : disabled
                        ? "text-[#4E4739] opacity-40"
                        : cn(
                            "hover:bg-white/[0.06]",
                            day.inMonth ? "text-[#E7DCC8]" : "text-[#8F8574]",
                            day.today &&
                              "text-[#F1CE79] ring-1 ring-inset ring-[#E9B84A]/45"
                          )
                  )}
                >
                  {day.day}
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-white/[0.06] px-0.5 pt-2">
            <button
              type="button"
              onClick={() => select(today)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2.5 text-[0.68rem] font-semibold text-[#C9A85B] transition-colors hover:text-[#F1CE79] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40"
            >
              Today
            </button>

            {clearable && value && (
              <button
                type="button"
                onClick={() => select("")}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2.5 text-[0.68rem] font-medium text-[#8F8574] transition-colors hover:text-[#E9A28C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
