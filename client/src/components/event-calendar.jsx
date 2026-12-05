import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { toISO, todayISO } from "@/lib/date";
import { eventCoversDate } from "@/lib/events";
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

const WEEKDAYS = [
  { short: "M", name: "Monday" },
  { short: "T", name: "Tuesday" },
  { short: "W", name: "Wednesday" },
  { short: "T", name: "Thursday" },
  { short: "F", name: "Friday" },
  { short: "S", name: "Saturday" },
  { short: "S", name: "Sunday" },
];

function parseISO(iso) {
  if (!iso) return null;
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day, 12);
}

function monthFor(iso) {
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

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);

    return {
      iso: toISO(date),
      day: date.getDate(),
      inMonth: date.getMonth() === view.month,
      label: date.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    };
  });
}

export default function EventCalendar({ events, selectedDate, onSelectDate, today = todayISO() }) {
  const selected = selectedDate || today;
  const [view, setView] = useState(() => monthFor(selected));

  useEffect(() => {
    const next = monthFor(selected);
    setView((current) =>
      current.year === next.year && current.month === next.month ? current : next
    );
  }, [selected]);

  const grid = useMemo(() => buildGrid(view), [view]);
  const eventsByDay = useMemo(() => {
    const map = new Map();

    grid.forEach((day) => {
      map.set(day.iso, events.filter((event) => eventCoversDate(event, day.iso)));
    });

    return map;
  }, [events, grid]);

  const currentMonth = monthFor(today);
  const isCurrentMonth = view.year === currentMonth.year && view.month === currentMonth.month;

  function goMonth(delta) {
    const next = shiftMonth(view, delta);
    const target =
      next.year === currentMonth.year && next.month === currentMonth.month
        ? today
        : toISO(new Date(next.year, next.month, 1, 12));

    setView(next);
    onSelectDate(target);
  }

  function goToday() {
    setView(currentMonth);
    onSelectDate(today);
  }

  return (
    <div className="rounded-[1.6rem] border border-[#E9B84A]/20 bg-[#0D0905]/75 p-3 sm:p-4">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => goMonth(-1)}
          aria-label="Previous month"
          className="grid size-11 shrink-0 place-items-center rounded-full text-[#A99D88] transition-colors hover:bg-white/[0.06] hover:text-[#F7EFDD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40"
        >
          <ChevronLeft className="size-4" strokeWidth={2} />
        </button>

        <div className="flex min-w-0 flex-1 items-center justify-center gap-1 sm:gap-2">
          <h2
            aria-live="polite"
            className="truncate text-[0.95rem] font-semibold tracking-[-0.02em] text-[#EDE3CF] sm:text-[1rem]"
          >
            {MONTHS[view.month]} <span className="font-normal text-[#8F8574]">{view.year}</span>
          </h2>
          <button
            type="button"
            onClick={goToday}
            className="inline-flex min-h-11 shrink-0 items-center px-0.5 text-[0.68rem] font-medium text-[#C9A85B] transition-colors hover:text-[#F1CE79] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40 sm:px-1 sm:text-[0.7rem]"
          >
            Today
          </button>
        </div>

        <button
          type="button"
          onClick={() => goMonth(1)}
          aria-label="Next month"
          className="grid size-11 shrink-0 place-items-center rounded-full text-[#A99D88] transition-colors hover:bg-white/[0.06] hover:text-[#F7EFDD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40"
        >
          <ChevronRight className="size-4" strokeWidth={2} />
        </button>
      </div>

      <div className="-mx-2 mt-3 grid grid-cols-7 sm:mx-0 sm:gap-1" aria-hidden="true">
        {WEEKDAYS.map((weekday, index) => (
          <span
            key={`${weekday.name}-${index}`}
            title={weekday.name}
            className="grid h-6 place-items-center text-[0.625rem] font-semibold uppercase tracking-[0.08em] text-[#8F8574]"
          >
            {weekday.short}
          </span>
        ))}
      </div>

      <div
        key={`${view.year}-${view.month}`}
        role="group"
        aria-label={`${MONTHS[view.month]} ${view.year} calendar`}
        className="vq-calendar-in -mx-2 mt-1 grid grid-cols-7 gap-y-1 sm:mx-0 sm:gap-1"
      >
        {grid.map((day) => {
          const dayEvents = eventsByDay.get(day.iso) ?? [];
          const count = dayEvents.length;
          const selectedDay = day.iso === selected;
          const isToday = day.iso === today;
          const countLabel = count ? `${count} ${count === 1 ? "event" : "events"}` : "no events";

          return (
            <button
              key={day.iso}
              type="button"
              onClick={() => onSelectDate(day.iso)}
              aria-pressed={selectedDay}
              aria-current={isToday ? "date" : undefined}
              aria-label={`${day.label}, ${countLabel}`}
              className={cn(
                "relative flex min-h-11 min-w-0 flex-col rounded-xl border p-1 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50 sm:min-h-[4.5rem] sm:p-1.5",
                selectedDay
                  ? "border-[#E9B84A]/60 bg-[#E9B84A]/[0.08]"
                  : "border-transparent hover:border-white/[0.1] hover:bg-white/[0.035]",
                !selectedDay && isToday && "border-white/[0.12] bg-white/[0.02]"
              )}
            >
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full text-[0.7rem] tabular-nums",
                  isToday
                    ? "bg-[#E9B84A] font-semibold text-[#241804]"
                    : selectedDay
                      ? "text-[#F1CE79]"
                      : day.inMonth
                        ? "text-[#D8CDB6]"
                        : "text-[#8F8574]"
                )}
              >
                {day.day}
              </span>

              <span className="mt-auto hidden min-w-0 flex-col gap-0.5 pt-1 sm:flex">
                {dayEvents.slice(0, 2).map((event) => (
                  <span
                    key={event.id}
                    className="flex min-w-0 items-center gap-1 rounded-[0.3rem] bg-white/[0.04] px-1 py-0.5 text-[0.6875rem] leading-tight text-[#B9AD97]"
                  >
                    <span aria-hidden className="size-1 shrink-0 rounded-full bg-[#C9A85B]" />
                    <span className="truncate">{event.title}</span>
                  </span>
                ))}
                {count > 2 && (
                  <span className="px-1 text-[0.625rem] leading-tight text-[#8F8574]">
                    +{count - 2} more
                  </span>
                )}
              </span>

              <span className="mt-auto flex items-center gap-0.5 pt-1 sm:hidden" aria-hidden="true">
                {dayEvents.slice(0, 3).map((event) => (
                  <span key={event.id} className="size-1.5 rounded-full bg-[#C9A85B]" />
                ))}
                {count > 3 && (
                  <span className="text-[0.625rem] leading-none text-[#8F8574]">+{count - 3}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
