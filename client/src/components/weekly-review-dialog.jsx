import { useMemo } from "react";
import { Check, Flame } from "lucide-react";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  DialogBackdrop,
  DialogHeaderBlock,
  dialogShellClass,
} from "@/components/dialog-kit";
import { formatDate, formatRange, isoDaysFromNow, todayISO } from "@/lib/date";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function completionsInRange(task, start, end) {
  return (task.completedDates ?? []).filter(
    (date) => date >= start && date <= end
  ).length;
}

function taskTouchedInRange(task, start, end) {
  return (task.completedDates ?? []).some(
    (date) => date >= start && date <= end
  );
}

export default function WeeklyReviewDialog({
  open,
  onOpenChange,
  tasks = [],
  events = [],
}) {
  const data = useMemo(() => {
    const today = todayISO();
    const todayDate = new Date(`${today}T12:00:00`);
    const todayIndex = (todayDate.getDay() + 6) % 7;
    const weekStart = isoDaysFromNow(-todayIndex);
    const weekEnd = isoDaysFromNow(6 - todayIndex);
    const previousStart = isoDaysFromNow(-todayIndex - 7);
    const previousEnd = isoDaysFromNow(-todayIndex - 1);

    const weekTasks = tasks.filter((task) => {
      if (task.frequency === "daily" || task.frequency === "weekly") return true;
      return Boolean(
        task.dueDate && task.dueDate >= weekStart && task.dueDate <= today
      );
    });

    const completedTasks = weekTasks.filter((task) =>
      taskTouchedInRange(task, weekStart, weekEnd)
    );
    const previousCompleted = tasks.filter((task) =>
      taskTouchedInRange(task, previousStart, previousEnd)
    ).length;

    const days = WEEKDAYS.map((weekday, index) => {
      const iso = isoDaysFromNow(index - todayIndex);
      const completed = tasks.reduce(
        (total, task) =>
          total + ((task.completedDates ?? []).includes(iso) ? 1 : 0),
        0
      );
      const xp = tasks.reduce(
        (total, task) =>
          total +
          ((task.completedDates ?? []).includes(iso)
            ? task.xpReward ?? 0
            : 0),
        0
      );

      return {
        iso,
        weekday,
        weekdayName: WEEKDAY_NAMES[index],
        day: Number(iso.slice(-2)),
        completed,
        xp,
        today: iso === today,
        future: iso > today,
      };
    });

    const weekXP = days.reduce((total, day) => total + day.xp, 0);
    const activeDays = days.filter((day) => !day.future && day.completed > 0).length;
    const bestDay = [...days]
      .filter((day) => !day.future)
      .sort((a, b) => b.completed - a.completed)[0];

    const topQuests = tasks
      .map((task) => ({
        task,
        count: completionsInRange(task, weekStart, weekEnd),
      }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    const upcomingEvents = [...events]
      .filter((event) => {
        const end = event.endDate || event.startDate;
        return Boolean(end && end >= today);
      })
      .sort((a, b) => (a.startDate || "").localeCompare(b.startDate || ""))
      .slice(0, 2);

    return {
      today,
      weekStart,
      weekEnd,
      completed: completedTasks.length,
      eligible: weekTasks.length,
      previousCompleted,
      weekXP,
      activeDays,
      bestDay,
      days,
      topQuests,
      upcomingEvents,
    };
  }, [tasks, events]);

  const maxDay = Math.max(1, ...data.days.map((day) => day.completed));
  const delta = data.completed - data.previousCompleted;
  const rangeLabel = formatRange(data.weekStart, data.weekEnd);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          dialogShellClass,
          "max-h-[calc(100svh-2rem)] overflow-y-auto overscroll-contain sm:max-w-[24.5rem]"
        )}
      >
        <DialogBackdrop />

        <div className="relative">
          <DialogHeaderBlock
            title="This week"
            description={rangeLabel}
          />

          <div className="px-6 pb-6">
            <div className="rounded-[1.35rem] border border-white/[0.07] bg-[#0A0704]/70 p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="flex items-baseline gap-1.5 leading-none">
                    <span className="text-[2.8rem] font-semibold tracking-[-0.05em] text-[#F7EFDD]">
                      {data.completed}
                    </span>
                    {data.eligible > 0 && (
                      <span className="text-[1.25rem] font-medium text-[#6E6555]">
                        / {data.eligible}
                      </span>
                    )}
                  </p>
                  <p className="mt-1.5 text-[0.76rem] text-[#9A8F7B]">
                    quests completed
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-[1.15rem] font-semibold text-[#E9C46A]">
                    {data.weekXP} XP
                  </p>
                  <p className="mt-0.5 text-[0.68rem] text-[#7E7463]">
                    earned this week
                  </p>
                </div>
              </div>

              <div className="mt-5 flex h-[6.2rem] items-end gap-1.5">
                {data.days.map((day, index) => (
                  <div
                    key={day.iso}
                    className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
                    aria-label={`${day.weekday} ${formatDate(day.iso)}: ${
                      day.future
                        ? "upcoming"
                        : `${day.completed} quest${
                            day.completed === 1 ? "" : "s"
                          } completed`
                    }`}
                  >
                    <div
                      className={cn(
                        "relative flex h-full w-full items-end justify-center overflow-hidden rounded-full bg-white/[0.035]",
                        day.today && "ring-1 ring-[#E9B84A]/40"
                      )}
                    >
                      <span
                        className={cn(
                          "vq-week-bar w-full max-w-[1.05rem] rounded-full",
                          day.completed > 0
                            ? "bg-[linear-gradient(180deg,#F3D488,#B47C1C)] shadow-[0_0_14px_rgba(233,184,74,0.2)]"
                            : "bg-white/[0.05]"
                        )}
                        style={{
                          height:
                            day.completed > 0
                              ? `${Math.max(14, (day.completed / maxDay) * 100)}%`
                              : "4px",
                          animationDelay: `${index * 45}ms`,
                        }}
                      />
                    </div>
                    <span
                      className={cn(
                        "text-[0.56rem] font-semibold uppercase tracking-[0.06em]",
                        day.today
                          ? "text-[#E9C46A]"
                          : day.future
                            ? "text-[#51493D]"
                            : "text-[#7E7463]"
                      )}
                    >
                      {day.weekday}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-[1.15rem] border border-white/[0.06] bg-[#0A0704]/70 px-3.5 py-3">
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.15em] text-[#7E7463]">
                  Active days
                </p>
                <p className="mt-1.5 flex items-baseline gap-1">
                  <span className="text-[1.6rem] font-semibold leading-none text-[#F3EBD9]">
                    {data.activeDays}
                  </span>
                  <span className="text-[0.7rem] text-[#7E7463]">/ 7</span>
                </p>
              </div>

              <div className="rounded-[1.15rem] border border-white/[0.06] bg-[#0A0704]/70 px-3.5 py-3">
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.15em] text-[#7E7463]">
                  Momentum
                </p>
                {data.previousCompleted > 0 ? (
                  <p className="mt-1.5 flex items-baseline gap-1.5">
                    <span
                      className={cn(
                        "text-[1.6rem] font-semibold leading-none",
                        delta > 0
                          ? "text-[#E9C46A]"
                          : delta < 0
                            ? "text-[#D6A08B]"
                            : "text-[#F3EBD9]"
                      )}
                    >
                      {delta > 0 ? "+" : ""}
                      {delta}
                    </span>
                    <span className="text-[0.68rem] text-[#7E7463]">
                      vs last week
                    </span>
                  </p>
                ) : (
                  <p className="mt-2 text-[0.82rem] text-[#9A8F7B]">First week</p>
                )}
              </div>
            </div>

            <section className="mt-5">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#8F8574]">
                  Kept in motion
                </h3>
                {data.bestDay?.completed > 0 && (
                  <p className="flex items-center gap-1 text-[0.68rem] text-[#9A8F7B]">
                    <Flame className="size-3 text-[#C9A85B]" strokeWidth={2} />
                    Best: {data.bestDay.weekdayName} · {data.bestDay.completed}
                  </p>
                )}
              </div>

              {data.topQuests.length > 0 ? (
                <ul className="mt-2.5 space-y-1">
                  {data.topQuests.map(({ task, count }) => (
                    <li
                      key={task.id}
                      className="flex items-center gap-2.5 rounded-xl px-1 py-2 text-sm"
                    >
                      <span className="grid size-6 shrink-0 place-items-center rounded-full border border-[#E9B84A]/20 bg-[#E9B84A]/[0.06] text-[#C9A85B]">
                        <Check className="size-3" strokeWidth={2.2} />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[#E4DAC6]">
                        {task.title}
                      </span>
                      <span className="shrink-0 text-[0.7rem] tabular-nums text-[#9A8F7B]">
                        {count}×
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2.5 rounded-xl border border-dashed border-white/[0.08] px-3.5 py-3 text-[0.75rem] leading-relaxed text-[#7E7463]">
                  No completions recorded this week.
                </p>
              )}
            </section>

            {data.upcomingEvents.length > 0 && (
              <section className="mt-5">
                <h3 className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#8F8574]">
                  Coming up
                </h3>
                <div className="mt-2.5 space-y-2">
                  {data.upcomingEvents.map((event) => {
                    const items = event.items ?? [];
                    const done = items.filter((item) => item.done).length;
                    const progress = items.length
                      ? Math.round((done / items.length) * 100)
                      : 0;

                    return (
                      <div
                        key={event.id}
                        className="rounded-xl border border-white/[0.06] bg-[#0A0704]/60 px-3.5 py-2.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="min-w-0 truncate text-[0.78rem] font-medium text-[#E4DAC6]">
                            {event.title}
                          </p>
                          <span className="shrink-0 text-[0.65rem] tabular-nums text-[#9A8F7B]">
                            {items.length ? `${done}/${items.length}` : "—"}
                          </span>
                        </div>
                        {items.length > 0 && (
                          <div className="mt-2 h-[2px] overflow-hidden rounded-full bg-white/[0.08]">
                            <span
                              className="block h-full rounded-full bg-[#E9B84A]/75"
                              style={{ width: progress + "%" }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
