import { Flame, Sparkles } from "lucide-react";

import { nextStreakMilestone } from "@/lib/gamification";
import { formatDateLong, isoDaysAgo, toISO } from "@/lib/date";
import { cn } from "@/lib/utils";

const WEEKDAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

const LEVEL_CLASSES = [
  "border-white/[0.05] bg-white/[0.035]",
  "border-[#E9B84A]/15 bg-[#E9B84A]/20",
  "border-[#E9B84A]/20 bg-[#E9B84A]/35",
  "border-[#E9B84A]/25 bg-[#E9B84A]/55",
  "border-[#F3D488]/50 bg-[#E9B84A] shadow-[0_0_12px_rgba(233,184,74,0.22)]",
];

function buildTrail(counts, days, today) {
  return Array.from({ length: days }, (_, index) => {
    const iso = isoDaysAgo(days - 1 - index);
    const date = new Date(`${iso}T12:00:00`);

    return {
      iso,
      count: counts[iso] ?? 0,
      initial: date.toLocaleDateString("en-US", { weekday: "narrow" }),
      today: iso === today,
    };
  });
}

function buildWeeks(counts, today, weekCount = 5) {
  const current = new Date(`${today}T12:00:00`);
  const offset = (current.getDay() + 6) % 7;
  const start = new Date(current);

  start.setDate(start.getDate() - offset - (weekCount - 1) * 7);

  return Array.from({ length: weekCount }, (_, weekIndex) =>
    Array.from({ length: 7 }, (_, dayIndex) => {
      const date = new Date(start);
      date.setDate(start.getDate() + weekIndex * 7 + dayIndex);
      const iso = toISO(date);

      return {
        iso,
        count: counts[iso] ?? 0,
        future: iso > today,
        today: iso === today,
      };
    })
  );
}

function StreakTrail({ counts, today }) {
  const days = buildTrail(counts, 7, today);

  return (
    <div className="mx-auto flex max-w-[20rem] items-center gap-1.5">
      {days.map((day) => {
        const active = day.count > 0;
        const label = `${formatDateLong(day.iso)}: ${day.count ? `${day.count} quest${day.count === 1 ? "" : "s"} completed` : "No quests completed"}`;

        return (
          <div key={day.iso} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <span
              className={cn(
                "text-[0.6rem] font-semibold uppercase tracking-[0.08em]",
                day.today ? "text-[#E9C46A]" : "text-[#776D5C]"
              )}
            >
              {day.initial}
            </span>
            <span
              role="img"
              aria-label={label}
              title={label}
              className={cn(
                "grid aspect-square w-full place-items-center rounded-[0.55rem] border transition-colors",
                active
                  ? "border-[#E9B84A]/40 bg-[linear-gradient(180deg,#F2CE69,#C89519)] text-[#241804] shadow-[0_6px_16px_-8px_rgba(233,184,74,0.8)]"
                  : "border-white/[0.06] bg-white/[0.035] text-[#6E6555]",
                day.today && "ring-1 ring-[#F7DA91]/80 ring-offset-2 ring-offset-[#100B05]"
              )}
            >
              {active ? (
                <Flame className="size-3.5" fill="currentColor" strokeWidth={0} aria-hidden />
              ) : (
                <span aria-hidden className="size-1 rounded-full bg-[#6E6555]" />
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function StreakCard({ counts, streak, today }) {
  const milestone = nextStreakMilestone(streak.current);
  const activeToday = (counts[today] ?? 0) > 0;
  const message = activeToday
    ? "You showed up today. Keep the fire going."
    : streak.current > 0
      ? "One quest today keeps the flame alive."
      : "Complete a quest to spark your first streak.";

  return (
    <section
      aria-labelledby="streak-heading"
      className="relative mt-3 overflow-hidden rounded-[1.6rem] border border-[#E9B84A]/25 bg-[linear-gradient(145deg,rgba(44,31,13,0.88),rgba(13,9,5,0.94)_58%)] p-3.5 shadow-[inset_0_1px_0_rgba(255,244,205,0.04)]"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-14 size-40 rounded-full bg-[radial-gradient(circle,rgba(214,150,24,0.22),transparent_68%)]"
      />

      <div className="relative flex items-center gap-3.5">
        <div className="grid size-[3rem] shrink-0 place-items-center rounded-[1.05rem] border border-[#E9B84A]/35 bg-[#E9B84A]/10">
          <Flame
            className="vq-flame size-[1.6rem] text-[#F1B842]"
            fill="currentColor"
            stroke="#3A2505"
            strokeWidth={1.3}
            aria-hidden
          />
        </div>

        <div className="min-w-0 flex-1">
          <h2
            id="streak-heading"
            className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[#CFC2AA]"
          >
            Current streak
          </h2>
          <p className="mt-1 flex items-baseline gap-1.5 leading-none">
            <span className="text-[2rem] font-semibold tracking-[-0.045em] text-[#F7EFDD]">
              {streak.current}
            </span>
            <span className="text-[0.8rem] font-medium text-[#B9A98B]">
              {streak.current === 1 ? "day" : "days"}
            </span>
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-[#8B8170]">
            Best
          </p>
          <p className="mt-1 text-[1.05rem] font-semibold tracking-[-0.02em] text-[#F3EBD9]">
            {streak.longest}
            <span className="ml-0.5 text-[0.7rem] font-medium text-[#8B8170]">d</span>
          </p>
        </div>
      </div>

      <div className="relative mt-3">
        <StreakTrail counts={counts} today={today} />
      </div>

      <div className="relative mt-3 flex items-start justify-between gap-3 border-t border-white/[0.06] pt-2.5">
        <p className="min-w-0 flex-1 text-[0.7rem] leading-snug text-[#9A8F7B]">{message}</p>
        {milestone.next ? (
          <p className="shrink-0 text-right text-[0.65rem] font-semibold leading-snug text-[#C9A85B]">
            {milestone.remaining}d to {milestone.next.name}
          </p>
        ) : (
          <p className="flex shrink-0 items-center gap-1 text-right text-[0.65rem] font-semibold text-[#E9C46A]">
            <Sparkles className="size-3" aria-hidden />
            Legend
          </p>
        )}
      </div>
    </section>
  );
}

export function StreakHeatmap({ counts, today }) {
  const weeks = buildWeeks(counts, today);
  const activeDays = weeks
    .flat()
    .filter((day) => !day.future && day.count > 0).length;

  return (
    <div className="mt-5">
      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAY_LABELS.map((label, index) => (
          <span
            key={`${label}-${index}`}
            aria-hidden
            className="pb-0.5 text-center text-[0.58rem] font-semibold uppercase tracking-[0.08em] text-[#6E6555]"
          >
            {label}
          </span>
        ))}

        {weeks.flat().map((day) => {
          if (day.future) {
            return <span key={day.iso} aria-hidden className="aspect-square rounded-[0.55rem]" />;
          }

          const level = Math.min(day.count, LEVEL_CLASSES.length - 1);

          return (
            <span
              key={day.iso}
              role="img"
              aria-label={`${formatDateLong(day.iso)}: ${day.count ? `${day.count} quest${day.count === 1 ? "" : "s"} completed` : "No quests completed"}`}
              title={`${formatDateLong(day.iso)}: ${day.count ? `${day.count} quest${day.count === 1 ? "" : "s"} completed` : "No quests completed"}`}
              className={cn(
                "aspect-square rounded-[0.55rem] border",
                LEVEL_CLASSES[level],
                day.today && "ring-1 ring-[#F7DA91]/80 ring-offset-2 ring-offset-[#0C0905]"
              )}
            />
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-[0.68rem] text-[#8B8170]">
          {activeDays} active {activeDays === 1 ? "day" : "days"} in the last 5 weeks
        </p>
        <div className="flex items-center gap-1.5 text-[0.58rem] text-[#6E6555]">
          <span>Less</span>
          {LEVEL_CLASSES.map((className, index) => (
            <span
              key={index}
              aria-hidden
              className={cn("size-2.5 rounded-[0.2rem] border", className)}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}

export function StreakMilestoneProgress({ current }) {
  const milestone = nextStreakMilestone(current);
  const progress = Math.min(Math.max(milestone.progress, 0), 1);

  return (
    <div className="mt-5 border-t border-white/[0.06] pt-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-[#8B8170]">
          Next milestone
        </p>
        <p className="text-right text-[0.72rem] font-semibold text-[#D8C49A]">
          {milestone.next
            ? `${milestone.next.name} · ${milestone.next.days} days`
            : "All milestones cleared"}
        </p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full bg-[linear-gradient(90deg,#A8751A,#F0C75E)] transition-[width] duration-500"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
      <p className="mt-2 text-[0.68rem] text-[#8B8170]">
        {milestone.next
          ? `${milestone.remaining} more ${milestone.remaining === 1 ? "day" : "days"} to go`
          : "You have reached the highest streak milestone."}
      </p>
    </div>
  );
}
