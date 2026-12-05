import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, Bell, CalendarPlus, ChevronRight, ListTodo } from "lucide-react";

import CharacterPicker from "@/components/character-picker";
import { CommandTrigger } from "@/components/command-palette";
import EventDialog from "@/components/event-dialog";
import JourneyCard from "@/components/journey-card";
import NotificationsDialog from "@/components/notifications-dialog";
import QuestDialog from "@/components/quest-dialog";
import StreakDetailDialog from "@/components/streak-detail-dialog";
import WeeklyReviewDialog from "@/components/weekly-review-dialog";
import { useApp } from "@/context/app-context";
import { usePageAdd } from "@/context/shell-context";
import { dayDiff, greeting, isoDaysAgo, todayISO } from "@/lib/date";
import {
  XP_PER_LEVEL,
  computeActivityStreak,
  completionCounts,
  levelFromXP,
  levelProgress,
  xpToNextLevel,
} from "@/lib/gamification";
import { userActivityStreak } from "@/lib/journey";
import { buildNotifications, relativeDayLabel } from "@/lib/notifications";
import { isTaskDone, sortTasksByUrgency } from "@/lib/tasks";
import { cn } from "@/lib/utils";

function LevelRing({ level, progress, xp }) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const ringRef = useRef(null);

  const open = hovered || pinned;
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const shown = Math.max(Math.min(progress, 1), 0.03);
  const xpIntoLevel = xp % XP_PER_LEVEL;
  const percent = Math.round(progress * 100);
  const remaining = xpToNextLevel(xp);

  useEffect(() => {
    if (!pinned) return undefined;

    function handlePointerDown(event) {
      if (ringRef.current?.contains(event.target)) return;
      setPinned(false);
      setHovered(false);
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setPinned(false);
        setHovered(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [pinned]);

  return (
    <div
      ref={ringRef}
      className="relative shrink-0"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        onClick={() => setPinned((value) => !value)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        aria-expanded={open}
        aria-controls="level-xp-progress"
        aria-label={`Level ${level}: ${xpIntoLevel} of ${XP_PER_LEVEL} XP. ${remaining} XP to level ${level + 1}.`}
        className="relative grid size-[5.5rem] cursor-pointer place-items-center rounded-full transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/60"
      >
        <div
          aria-hidden
          className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(214,150,24,0.38),transparent_68%)] blur-md"
        />
        <svg viewBox="0 0 96 96" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke="rgba(246,238,220,0.1)"
            strokeWidth="4"
          />
          <circle
            key={`${level}-${shown}`}
            className="vq-level-arc"
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke="#E0AE3E"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            style={{
              "--vq-ring-full": circumference,
              "--vq-ring-gap": circumference * (1 - shown),
            }}
          />
          <g
            className="vq-ring-marker"
            style={{ transform: `rotate(${shown * 360}deg)` }}
          >
            <circle cx="88" cy="48" r="5.5" fill="rgba(255, 232, 166, 0.16)" />
            <circle cx="88" cy="48" r="2.2" fill="#FFF4D2" />
          </g>
        </svg>
        <div className="relative text-center">
          <span className="block text-xl font-semibold leading-none text-[#F7EFDD]">{level}</span>
          <span className="mt-1 block text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-[#E0AE3E]">
            Level
          </span>
        </div>
      </button>

      <div
        id="level-xp-progress"
        aria-hidden={!open}
        className={cn(
          "absolute right-0 top-full z-30 mt-2.5 w-[10.5rem] rounded-2xl border border-[#E9B84A]/30 bg-[#140F08]/95 px-3.5 py-3 text-left shadow-[0_18px_40px_-16px_rgba(0,0,0,0.95)] backdrop-blur-sm transition duration-150 ease-out",
          open
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-1 opacity-0"
        )}
      >
        <span
          aria-hidden
          className="absolute -top-[5px] right-[2.1rem] size-2.5 rotate-45 rounded-[2px] border-l border-t border-[#E9B84A]/30 bg-[#140F08]"
        />
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-[#C6A45E]">
            Level {level}
          </span>
          <span className="text-[0.6875rem] tabular-nums text-[#9A8F7B]">{percent}%</span>
        </div>
        <p className="mt-1.5 flex items-baseline gap-1 text-[0.95rem] font-semibold leading-none tabular-nums text-[#F7EFDD]">
          {xpIntoLevel}
          <span className="text-[0.66rem] font-medium tracking-[0.04em] text-[#9A8F7B]">
            / {XP_PER_LEVEL} XP
          </span>
        </p>
        <div className="mt-2 h-[5px] overflow-hidden rounded-full bg-white/[0.08]">
          <div
            className="h-full rounded-full bg-[linear-gradient(90deg,#C89519,#F7DA91)] shadow-[0_0_12px_rgba(233,184,74,0.55)] transition-[width] duration-500"
            style={{ width: `${Math.max(percent, 2)}%` }}
          />
        </div>
        <p className="mt-1.5 text-[0.66rem] leading-snug text-[#9A8F7B]">
          {remaining} XP to level {level + 1}
        </p>
      </div>
    </div>
  );
}

function EventCardTexture() {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 156 156"
        fill="none"
        className="vq-event-arc pointer-events-none absolute -right-10 -top-10 z-0 size-36"
      >
        <circle cx="78" cy="78" r="61" stroke="#E9B84A" strokeOpacity=".13" />
        <circle
          cx="78"
          cy="78"
          r="45"
          stroke="#E9B84A"
          strokeOpacity=".09"
          strokeDasharray="1 8"
        />
        <path
          d="M17 78a61 61 0 0 1 122 0"
          stroke="#E9B84A"
          strokeOpacity=".36"
        />
        <path
          d="M33 78a45 45 0 0 1 90 0"
          stroke="#F7DA91"
          strokeOpacity=".17"
          strokeDasharray="28 10"
        />
        <circle cx="139" cy="78" r="2.2" fill="#F7DA91" fillOpacity=".8" />
      </svg>
      <span aria-hidden="true" className="vq-event-stars" />
    </>
  );
}

export default function Dashboard() {
  const { currentUser, preferences, userTasks, userEvents, toggleTaskComplete } = useApp();
  const navigate = useNavigate();

  const [addOpen, setAddOpen] = useState(false);
  const [eventAddOpen, setEventAddOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [streakOpen, setStreakOpen] = useState(false);
  const [weekOpen, setWeekOpen] = useState(false);
  const [characterPickerOpen, setCharacterPickerOpen] = useState(false);

  usePageAdd({
    addLabel: "Add new",
    addActions: [
      {
        id: "quest",
        label: "New quest",
        Icon: ListTodo,
        onSelect: () => setAddOpen(true),
      },
      {
        id: "event",
        label: "New event",
        Icon: CalendarPlus,
        onSelect: () => setEventAddOpen(true),
      },
    ],
  });

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Dashboard · VisionQuest";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  // The server projects its `today` from this device's timezone, so quests
  // and the dashboard agree even when the server runs in another zone.
  const today = currentUser?.today || todayISO();
  const weekStart = isoDaysAgo((new Date(`${today}T12:00:00`).getDay() + 6) % 7, today);
  const firstName = currentUser?.name?.trim().split(/\s+/)[0] || "there";

  const weekQuests = userTasks.filter((task) => {
    if (task.frequency === "daily" || task.frequency === "weekly") return true;
    return Boolean(task.dueDate && task.dueDate >= weekStart && task.dueDate <= today);
  });

  // A daily quest done Mon/Tue/Wed counts three times: this tracks completions,
  // not how many different quests were touched.
  const weekCompletions = userTasks.reduce(
    (sum, task) =>
      sum + (task.completedDates ?? []).filter((date) => date >= weekStart && date <= today).length,
    0
  );
  const weekOpportunities = weekQuests.reduce((sum, task) => {
    if (task.frequency === "daily") {
      const start = task.dueDate && task.dueDate > weekStart ? task.dueDate : weekStart;
      return sum + Math.max(0, dayDiff(start, today) + 1);
    }
    return sum + 1;
  }, 0);
  const totalXP = currentUser?.totalXP ?? 0;
  const level = levelFromXP(totalXP);
  const progress = levelProgress(totalXP);
  const activityCounts = completionCounts(userTasks);
  const streak = userActivityStreak(currentUser, userTasks);

  const upcomingEvents = [...userEvents]
    .filter((event) => {
      const end = event.endDate || event.startDate;
      return Boolean(end && end >= today);
    })
    .sort((a, b) => (a.startDate || "").localeCompare(b.startDate || ""));

  const todaysQuests = sortTasksByUrgency(
    userTasks.filter((task) => {
      if (task.frequency === "daily" || task.frequency === "weekly") return true;
      return !task.dueDate || task.dueDate <= today;
    }),
    today
  );

  const nextUpQuests = todaysQuests
    .filter((task) => !isTaskDone(task, today))
    .slice(0, 3);

  const notifications = buildNotifications(userTasks, userEvents);
  const hasAttention =
    preferences.notificationDot && notifications.some((item) => item.attention);
  const attentionCount = notifications.filter((item) => item.attention).length;

  if (!currentUser) return <Navigate to="/login" replace />;

  return (
    <>
      <header className="flex items-start justify-between gap-4">
        <h1 className="min-w-0 flex-1">
          <span className="block text-[1.15rem] font-normal text-[#D6C9B2]">
            {greeting()},
          </span>
          <span className="mt-0.5 block truncate text-[clamp(2.6rem,12vw,3.25rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-[#F7EFDD]">
            {firstName}!
          </span>
        </h1>

        <CommandTrigger className="md:hidden" />

        <button
          type="button"
          onClick={() => setNotificationsOpen(true)}
          aria-label={hasAttention ? `Notifications, ${attentionCount} unread` : "Notifications"}
          className="relative -mr-2 mt-0.5 grid size-11 shrink-0 place-items-center rounded-full text-[#F0E6D2] transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50 md:hidden"
        >
          <Bell className="size-[22px]" strokeWidth={1.7} />
          {hasAttention && (
            <span
              aria-hidden
              className="absolute right-2.5 top-2.5 size-1.5 rounded-full bg-[#E9B84A] ring-2 ring-[#0A0703]"
            />
          )}
        </button>
      </header>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,1fr)_20rem] md:items-start lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 md:col-start-1 md:row-start-1">
          <JourneyCard
            tasks={todaysQuests}
            streak={streak}
            onOpenStreak={() => setStreakOpen(true)}
            onCustomize={() => setCharacterPickerOpen(true)}
            onViewAll={() => navigate("/quests")}
            onAdd={() => setAddOpen(true)}
          />
        </div>

        <aside className="min-w-0 space-y-6 md:sticky md:top-24 md:col-start-2 md:row-span-2 md:row-start-1">
          <section
            aria-labelledby="week-heading"
            className="relative rounded-[1.75rem] border border-[#E9B84A]/25 bg-[#0F0B06]/80 p-5 shadow-[inset_0_1px_0_rgba(255,244,205,0.04)] sm:p-6"
          >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.75rem]"
        >
          <div className="absolute -right-12 -top-16 size-56 rounded-full bg-[radial-gradient(circle,rgba(214,150,24,0.16),transparent_68%)]" />
        </div>

        <div className="relative flex items-center justify-between gap-5">
          <div className="min-w-0">
            <h2
              id="week-heading"
              className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-[#CFC2AA]"
            >
              This week
            </h2>
            <p className="mt-3 flex items-baseline gap-1.5 leading-none">
              <span className="text-[3.4rem] font-semibold tracking-[-0.05em] text-[#F7EFDD]">
                {weekCompletions}
              </span>
              <span className="text-[1.6rem] font-medium text-[#6E6555]">
                / {weekOpportunities}
              </span>
            </p>
            <p className="mt-2 text-[0.85rem] text-[#9A8F7B]">quests completed</p>
          </div>

          <LevelRing level={level} progress={progress} xp={totalXP} />
        </div>

        <button
          type="button"
          onClick={() => setWeekOpen(true)}
          aria-haspopup="dialog"
          className="relative mt-3 flex min-h-11 w-full items-center justify-between border-t border-white/[0.06] pt-3 text-left text-[0.73rem] text-[#A99D88] transition-colors hover:text-[#E9D9B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40"
        >
          <span>Week in review</span>
          <ChevronRight className="size-3.5" strokeWidth={1.9} />
        </button>
          </section>

          {nextUpQuests.length > 0 && (
            <section className="hidden md:block rounded-[1.75rem] border border-white/[0.07] bg-[#0F0B06]/70 p-5 shadow-[inset_0_1px_0_rgba(255,244,205,0.035)]">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-[#A6977D]">
                  Next up
                </h2>
                <Link
                  to="/quests"
                  className="rounded-full px-2 py-1 text-[0.72rem] font-medium text-[#CDB78B] transition-colors hover:text-[#F1D28D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/45"
                >
                  All quests
                </Link>
              </div>
              <ul className="mt-3 space-y-1.5">
                {nextUpQuests.map((task) => (
                  <li key={task.id}>
                    <Link
                      to={`/quests?quest=${encodeURIComponent(task.id)}`}
                      className="group flex min-w-0 items-center gap-3 rounded-xl px-1.5 py-2.5 transition-colors hover:bg-white/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/45"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-full border border-[#E9B84A]/20 bg-[#E9B84A]/[0.06] text-[#C9A85B]">
                        <ListTodo className="size-[15px]" strokeWidth={1.8} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.8rem] font-medium leading-snug text-[#E8DDC8]">
                          {task.title}
                        </span>
                        <span className="mt-0.5 block text-[0.68rem] text-[#8B8170]">
                          {task.dueDate
                            ? task.dueDate < today
                              ? "Overdue"
                              : relativeDayLabel(task.dueDate, today)
                            : task.frequency === "weekly"
                              ? "Weekly"
                              : task.frequency === "daily"
                                ? "Daily"
                                : "Anytime"}
                          {" · "}
                          {task.xpReward ?? 0} XP
                        </span>
                      </span>
                      <ChevronRight
                        className="size-3.5 shrink-0 text-[#6D6354] transition-transform group-hover:translate-x-0.5 group-hover:text-[#C9A85B]"
                        strokeWidth={1.9}
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>

        <section
          id="upcoming-events"
          className="mt-2 scroll-mt-6 md:col-start-1 md:row-start-2 md:mt-0 md:scroll-mt-24"
        >
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-[1.3rem] font-semibold tracking-[-0.02em] text-[#F3EBD9]">
            Upcoming Events
          </h2>
          {upcomingEvents.length > 2 && (
            <button
              type="button"
              onClick={() => navigate("/events")}
              className="group -my-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 px-1 text-sm text-[#B7AB95] transition-colors hover:text-[#E9D9B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
            >
              See all
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                strokeWidth={1.8}
              />
            </button>
          )}
        </div>

        <div className="no-scrollbar -mx-5 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 md:pb-0">
          {upcomingEvents.length === 0 ? (
            <Link
              to="/events"
              className="group flex h-[10.5rem] w-full flex-col justify-end rounded-[1.5rem] border border-dashed border-[#E9B84A]/20 bg-[#0E0A06]/60 p-4 transition-colors hover:border-[#E9B84A]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40 md:col-span-2"
            >
              <p className="text-[1.02rem] font-semibold text-[#EDE3CF]">Nothing planned yet</p>
              <span className="mt-3 inline-flex items-center gap-1 text-[0.72rem] font-medium text-[#C9A85B]">
                Plan something
                <ArrowRight
                  className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={1.9}
                />
              </span>
            </Link>
          ) : (
            upcomingEvents.map((event) => {
              const start = event.startDate || event.endDate;
              const label =
                start && start < today
                  ? "Ongoing"
                  : relativeDayLabel(start, today);
              const items = event.items ?? [];
              const totalItems = items.length;
              const doneItems = items.filter((item) => item.done).length;
              const nextItem = items.find((item) => !item.done)?.text;
              const progress = totalItems
                ? Math.round((doneItems / totalItems) * 100)
                : 0;

              return (
                <Link
                  key={event.id}
                  to={"/events?event=" + encodeURIComponent(event.id)}
                  aria-label={
                    totalItems
                      ? `View event: ${event.title}, ${doneItems} of ${totalItems} checklist items complete`
                      : "View event: " + event.title
                  }
                  className="vq-event-card relative isolate flex h-[10.5rem] w-[42%] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-[1.5rem] border border-[#E9B84A]/25 p-4 transition-colors hover:border-[#E9B84A]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40 md:h-44 md:w-auto md:min-w-0"
                >
                  <EventCardTexture />
                  <span className="absolute left-4 top-4 z-10 rounded-full border border-[#E9B84A]/13 bg-[#E9B84A]/12 px-2.5 py-1 text-[0.75rem] font-semibold text-[#E0B04A]">
                    {label}
                  </span>
                  <div className="relative z-10">
                    <h3 className="line-clamp-2 text-[1.02rem] font-semibold leading-snug text-[#F6EEDC]">
                      {event.title}
                    </h3>
                    <p className="mt-0.5 truncate text-[0.78rem] text-[#948A78]">
                      {event.eventType || "Your event"}
                    </p>

                    {totalItems > 0 && (
                      <div className="mt-2">
                        <div className="flex items-center gap-2">
                          <span
                            aria-hidden
                            className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/[0.1]"
                          >
                            <span
                              className="block h-full rounded-full bg-[#E9B84A]/80"
                              style={{ width: progress + "%" }}
                            />
                          </span>
                          <span className="shrink-0 text-[0.6875rem] font-medium tabular-nums text-[#B9A98B]">
                            {doneItems}/{totalItems}
                          </span>
                        </div>
                        {nextItem && (
                          <p
                            title={nextItem}
                            className="mt-1.5 truncate text-[0.75rem] leading-snug text-[#8B8170]"
                          >
                            Next: {nextItem}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })
          )}
        </div>
        </section>
      </div>

      <CharacterPicker open={characterPickerOpen} onOpenChange={setCharacterPickerOpen} />

      <WeeklyReviewDialog
        open={weekOpen}
        onOpenChange={setWeekOpen}
        tasks={userTasks}
        events={userEvents}
      />

      <StreakDetailDialog
        open={streakOpen}
        onOpenChange={setStreakOpen}
        counts={activityCounts}
        streak={streak}
        tasks={userTasks}
        today={today}
      />

      <NotificationsDialog
        open={notificationsOpen}
        onOpenChange={setNotificationsOpen}
        notifications={notifications}
      />

      <QuestDialog open={addOpen} onOpenChange={setAddOpen} />
      <EventDialog open={eventAddOpen} onOpenChange={setEventAddOpen} />

    </>
  );
}
