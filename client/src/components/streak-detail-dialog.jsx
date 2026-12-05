import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Flame } from "lucide-react";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  DialogBackdrop,
  DialogHeaderBlock,
  dialogShellClass,
} from "@/components/dialog-kit";
import { StreakMilestoneProgress } from "@/components/streak-card";
import { formatDateLong, toISO, todayISO } from "@/lib/date";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

const DAY_CLASSES = [
  "border-white/[0.06] bg-white/[0.025] text-[#8F8574]",
  "border-[#E9B84A]/20 bg-[#E9B84A]/15 text-[#D8C49A]",
  "border-[#E9B84A]/30 bg-[#E9B84A]/30 text-[#F3EBD9]",
  "border-[#E9B84A]/40 bg-[#E9B84A]/55 text-[#241804]",
  "border-[#F3D488]/50 bg-[#E9B84A] text-[#241804] shadow-[0_0_12px_rgba(233,184,74,0.18)]",
];

function monthStart(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month - 1, 1, 12);
}

function shiftMonth(monthKey, delta) {
  const date = monthStart(monthKey);
  date.setMonth(date.getMonth() + delta);
  return toISO(date).slice(0, 7);
}

function buildMonth(monthKey, counts, today) {
  const start = monthStart(monthKey);
  const year = start.getFullYear();
  const month = start.getMonth();
  const offset = (start.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: offset }, () => null);

  for (let day = 1; day <= days; day += 1) {
    const date = new Date(year, month, day, 12);
    const iso = toISO(date);

    cells.push({
      iso,
      day,
      count: counts[iso] ?? 0,
      future: iso > today,
      today: iso === today,
    });
  }

  while (cells.length % 7 !== 0) cells.push(null);

  return cells;
}

export default function StreakDetailDialog({
  open,
  onOpenChange,
  counts,
  streak,
  tasks = [],
  today: userToday,
}) {
  const today = typeof userToday === "string" ? userToday : todayISO();
  const currentMonth = today.slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [selectedDay, setSelectedDay] = useState(today);

  useEffect(() => {
    if (!open) return;
    setMonth(currentMonth);
    setSelectedDay(today);
  }, [open, currentMonth, today]);

  const dayActivity = useMemo(() => {
    const activity = {};

    (Array.isArray(tasks) ? tasks : []).forEach((task) => {
      const reward = task.xpReward ?? 0;

      new Set(task.completedDates ?? []).forEach((iso) => {
        if (!activity[iso]) activity[iso] = { count: 0, xp: 0, titles: [] };
        activity[iso].count += 1;
        activity[iso].xp += reward;
        activity[iso].titles.push(task.title || "Quest");
      });
    });

    return activity;
  }, [tasks]);

  function changeMonth(delta) {
    setMonth((value) => shiftMonth(value, delta));
    setSelectedDay(null);
  }

  const cells = buildMonth(month, counts, today);
  const activeDays = cells.filter((day) => day && day.count > 0).length;
  const monthLabel = monthStart(month).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  const todayActive = (counts[today] ?? 0) > 0;
  const isCurrentMonth = month === currentMonth;
  const statusCopy = todayActive
    ? "Today is counted."
    : streak.current === 0
      ? "Complete a quest to start a streak."
      : "Complete a quest today to keep it alive.";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          dialogShellClass,
          "flex max-h-[min(90svh,42rem)] flex-col overflow-hidden",
          "max-sm:bottom-3 max-sm:top-auto max-sm:max-h-[calc(100svh-1.5rem)] max-sm:translate-y-0"
        )}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          event.currentTarget.focus();
        }}
      >
        <DialogBackdrop />

        <DialogHeaderBlock
          title="Streak"
          description="Every completed quest keeps the fire going."
        />

        <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
          <section className="relative mt-4 overflow-hidden rounded-[1.5rem] border border-[#E9B84A]/25 bg-[linear-gradient(145deg,rgba(49,34,14,0.9),rgba(12,8,4,0.96)_62%)] p-5 shadow-[inset_0_1px_0_rgba(255,244,205,0.05)]">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-14 -top-16 size-48 rounded-full bg-[radial-gradient(circle,rgba(233,184,74,0.22),transparent_68%)]"
            />

            <div className="relative flex items-center justify-between gap-4">
              <div>
                <p className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-[#CFC2AA]">
                  Current streak
                </p>
                <p className="mt-2 flex items-baseline gap-2 leading-none">
                  <span className="text-[3.6rem] font-semibold tracking-[-0.055em] text-[#F7EFDD]">
                    {streak.current}
                  </span>
                  <span className="text-[0.86rem] font-medium text-[#B9A98B]">
                    {streak.current === 1 ? "day" : "days"}
                  </span>
                </p>
                <p
                  className={cn(
                    "mt-2 text-[0.75rem] font-medium",
                    todayActive ? "text-[#C9A85B]" : "text-[#8B8170]"
                  )}
                >
                  {statusCopy}
                </p>
              </div>

              <span className="relative grid size-[4.4rem] shrink-0 place-items-center rounded-full border border-[#E9B84A]/35 bg-[#E9B84A]/10">
                <span
                  aria-hidden
                  className="absolute inset-1 rounded-full border border-[#E9B84A]/15"
                />
                <Flame
                  className="vq-flame relative size-8 text-[#F1B842]"
                  fill="currentColor"
                  stroke="#3A2505"
                  strokeWidth={1.2}
                  aria-hidden
                />
              </span>
            </div>
          </section>

          <div className="mt-5 flex items-center justify-between gap-3">
            <h3 className="text-[0.95rem] font-semibold tracking-[-0.01em] text-[#E8DDC8]">
              History
            </h3>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
                className="grid size-8 place-items-center rounded-full text-[#8B8170] transition-colors hover:bg-white/[0.04] hover:text-[#F3EBD9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
              >
                <ChevronLeft className="size-3.5" strokeWidth={2} aria-hidden />
              </button>
              <span
                aria-live="polite"
                className="min-w-[6.4rem] text-center text-[0.75rem] font-semibold tracking-[-0.01em] text-[#B9AD97]"
              >
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={() => changeMonth(1)}
                disabled={isCurrentMonth}
                aria-label="Next month"
                className="grid size-8 place-items-center rounded-full text-[#8B8170] transition-colors hover:bg-white/[0.04] hover:text-[#F3EBD9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40 disabled:pointer-events-none disabled:opacity-30"
              >
                <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden />
              </button>
            </div>
          </div>

          <div
            role="group"
            aria-label={`Quest activity for ${monthLabel}`}
            className="mt-3 rounded-[1.25rem] border border-white/[0.06] bg-[#0A0704]/70 p-3"
          >
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map((label, index) => (
                <span
                  key={`${label}-${index}`}
                  aria-hidden
                  className="pb-0.5 text-center text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-[#8F8574]"
                >
                  {label}
                </span>
              ))}

              {cells.map((day, index) => {
                if (!day) {
                  return <span key={`blank-${index}`} aria-hidden className="aspect-square" />;
                }

                const label = `${formatDateLong(day.iso)}: ${
                  day.count
                    ? `${day.count} quest${day.count === 1 ? "" : "s"} completed`
                    : "No quests completed"
                }`;

                if (day.future) {
                  return (
                    <span
                      key={day.iso}
                      aria-hidden
                      className="grid aspect-square place-items-center rounded-[0.5rem] text-[0.6875rem] tabular-nums text-[#554D41]"
                    >
                      {day.day}
                    </span>
                  );
                }

                return (
                  <button
                    key={day.iso}
                    type="button"
                    onClick={() => setSelectedDay(day.iso)}
                    aria-pressed={selectedDay === day.iso}
                    aria-current={day.today ? "date" : undefined}
                    aria-label={label}
                    title={label}
                    className={cn(
                      "grid aspect-square cursor-pointer place-items-center rounded-[0.5rem] border text-[0.6875rem] font-medium tabular-nums transition-[border-color,background-color,box-shadow] hover:border-[#E9B84A]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45",
                      DAY_CLASSES[Math.min(day.count, DAY_CLASSES.length - 1)],
                      day.today && "ring-1 ring-[#F7DA91]/80 ring-offset-2 ring-offset-[#0A0704]",
                      selectedDay === day.iso &&
                        "border-[#F3D488] ring-2 ring-[#F3D488]/70 ring-offset-2 ring-offset-[#0A0704]"
                    )}
                  >
                    {day.day}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            aria-live="polite"
            className="mt-3 rounded-[1.15rem] border border-white/[0.06] bg-[#0A0704]/70 px-3.5 py-3"
          >
            {selectedDay ? (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="text-[0.75rem] font-semibold text-[#E8DDC8]">
                    {formatDateLong(selectedDay)}
                  </p>
                  <p className="text-[0.75rem] font-medium text-[#C9A85B]">
                    {dayActivity[selectedDay]?.count
                      ? `${dayActivity[selectedDay].count} quest${
                          dayActivity[selectedDay].count === 1 ? "" : "s"
                        } completed${
                          dayActivity[selectedDay].xp > 0
                            ? ` · +${dayActivity[selectedDay].xp} XP`
                            : ""
                        }`
                      : "A quiet day."}
                  </p>
                </div>
                {dayActivity[selectedDay]?.titles?.length > 0 && (
                  <p className="mt-1.5 line-clamp-2 text-[0.75rem] leading-relaxed text-[#8B8170]">
                    {dayActivity[selectedDay].titles.join(" · ")}
                  </p>
                )}
              </>
            ) : (
              <p className="text-[0.75rem] text-[#8F8574]">
                Tap a day to see its quests.
              </p>
            )}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-[1.15rem] border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-[#8F8574]">
                Active days
              </p>
              <p className="mt-1.5 text-[1.15rem] font-semibold tracking-[-0.02em] text-[#F3EBD9]">
                {activeDays}
                <span className="ml-1 text-[0.66rem] font-medium text-[#8B8170]">
                  this month
                </span>
              </p>
            </div>
            <div className="rounded-[1.15rem] border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-[#8F8574]">
                Best streak
              </p>
              <p className="mt-1.5 text-[1.15rem] font-semibold tracking-[-0.02em] text-[#F3EBD9]">
                {streak.longest}
                <span className="ml-1 text-[0.66rem] font-medium text-[#8B8170]">
                  {streak.longest === 1 ? "day" : "days"}
                </span>
              </p>
            </div>
          </div>

          <StreakMilestoneProgress current={streak.current} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
