import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, Bell, CalendarPlus, Check, ListTodo } from "lucide-react";

import AppShell from "@/components/app-shell";
import EventDialog from "@/components/event-dialog";
import NotificationsDialog from "@/components/notifications-dialog";
import QuestDialog from "@/components/quest-dialog";
import { StreakCard } from "@/components/streak-card";
import { useApp } from "@/context/app-context";
import { dayDiff, greeting, isoDaysAgo, todayISO } from "@/lib/date";
import {
  computeActivityStreak,
  completionCounts,
  levelFromXP,
  levelProgress,
} from "@/lib/gamification";
import { buildNotifications, relativeDayLabel } from "@/lib/notifications";
import { cn } from "@/lib/utils";

const FREQUENCY_LABEL = {
  daily: "Daily",
  weekly: "Weekly",
  "one-time": "One-time",
};

function isQuestDone(task, today) {
  if (task.frequency === "one-time") return task.completedDates.length > 0;
  return task.completedDates.includes(today);
}

function LevelRing({ level, progress }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const shown = Math.max(Math.min(progress, 1), 0.03);

  return (
    <div className="relative grid size-[5.5rem] shrink-0 place-items-center">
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
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke="#E0AE3E"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - shown)}
        />
      </svg>
      <div className="relative text-center">
        <span className="block text-xl font-semibold leading-none text-[#F7EFDD]">{level}</span>
        <span className="mt-1 block text-[0.55rem] font-semibold uppercase tracking-[0.16em] text-[#E0AE3E]">
          Level
        </span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { currentUser, userTasks, userEvents, toggleTaskComplete } = useApp();
  const navigate = useNavigate();

  const [activeNav, setActiveNav] = useState("home");
  const [addOpen, setAddOpen] = useState(false);
  const [eventAddOpen, setEventAddOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Dashboard · VisionQuest";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const today = todayISO();
  const weekStart = isoDaysAgo((new Date().getDay() + 6) % 7);
  const firstName = currentUser?.name?.trim().split(/\s+/)[0] || "there";

  const weekQuests = userTasks.filter((task) => {
    if (task.frequency === "daily" || task.frequency === "weekly") return true;
    return Boolean(task.dueDate && task.dueDate >= weekStart && task.dueDate <= today);
  });
  const weekCompleted = weekQuests.filter((task) =>
    task.completedDates.some((date) => date >= weekStart && date <= today)
  ).length;

  const level = levelFromXP(currentUser?.totalXP ?? 0);
  const progress = levelProgress(currentUser?.totalXP ?? 0);
  const activityCounts = completionCounts(userTasks);
  const streak = computeActivityStreak(userTasks);

  const upcomingEvents = [...userEvents]
    .filter((event) => {
      const end = event.endDate || event.startDate;
      return Boolean(end && end >= today);
    })
    .sort((a, b) => (a.startDate || "").localeCompare(b.startDate || ""));

  const todaysQuests = userTasks.filter((task) => {
    if (task.frequency === "daily" || task.frequency === "weekly") return true;
    return !task.dueDate || task.dueDate <= today;
  });

  const visibleQuests = todaysQuests.slice(0, 3);
  const hasAlert = upcomingEvents.some((event) => {
    const start = event.startDate || event.endDate;
    return start ? dayDiff(today, start) <= 3 : false;
  });
  const notifications = buildNotifications(todaysQuests, upcomingEvents);
  const quickAddActions = [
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
  ];

  function handleNavigate(id) {
    if (id === "profile") {
      navigate("/profile");
      return;
    }

    if (id === "quests") {
      navigate("/quests");
      return;
    }

    if (id === "events") {
      navigate("/events");
      return;
    }

    setActiveNav(id);
    if (id === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  if (!currentUser) return <Navigate to="/login" replace />;

  return (
    <AppShell
      active={activeNav}
      onNavigate={handleNavigate}
      addLabel="Add new"
      addActions={quickAddActions}
    >
      <header className="flex items-start justify-between gap-4">
        <h1 className="min-w-0">
          <span className="block text-[1.15rem] font-normal text-[#D6C9B2]">
            {greeting()},
          </span>
          <span className="mt-0.5 block truncate text-[clamp(2.6rem,12vw,3.25rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-[#F7EFDD]">
            {firstName}!
          </span>
        </h1>

        <button
          type="button"
          onClick={() => setNotificationsOpen(true)}
          aria-label="Notifications"
          className="relative -mr-2 mt-0.5 grid size-11 shrink-0 place-items-center rounded-full text-[#F0E6D2] transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
        >
          <Bell className="size-[22px]" strokeWidth={1.7} />
          {hasAlert && (
            <span
              aria-hidden
              className="absolute right-2.5 top-2.5 size-1.5 rounded-full bg-[#E9B84A] ring-2 ring-[#0A0703]"
            />
          )}
        </button>
      </header>

      <section
        aria-labelledby="week-heading"
        className="relative mt-6 overflow-hidden rounded-[1.75rem] border border-[#E9B84A]/25 bg-[#0F0B06]/80 p-5 shadow-[inset_0_1px_0_rgba(255,244,205,0.04)] sm:p-6"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -right-12 -top-16 size-56 rounded-full bg-[radial-gradient(circle,rgba(214,150,24,0.16),transparent_68%)]"
        />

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
                {weekCompleted}
              </span>
              <span className="text-[1.6rem] font-medium text-[#6E6555]">/ {weekQuests.length}</span>
            </p>
            <p className="mt-2 text-[0.85rem] text-[#9A8F7B]">quests completed</p>
          </div>

          <LevelRing level={level} progress={progress} />
        </div>
      </section>

      <StreakCard counts={activityCounts} streak={streak} today={today} />

      <section id="upcoming-events" className="mt-9 scroll-mt-6">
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

        <div className="no-scrollbar -mx-5 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:-mx-6 sm:px-6">
          {upcomingEvents.length === 0 ? (
            <Link
              to="/events"
              className="group flex h-[10.5rem] w-full flex-col justify-end rounded-[1.5rem] border border-dashed border-[#E9B84A]/20 bg-[#0E0A06]/60 p-4 transition-colors hover:border-[#E9B84A]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
            >
              <p className="text-[1.02rem] font-semibold text-[#EDE3CF]">Nothing planned yet</p>
              <p className="mt-1 text-[0.78rem] text-[#948A78]">
                Trips, exams, and birthdays will show up here.
              </p>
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

              return (
                <Link
                  key={event.id}
                  to="/events"
                  aria-label={"View events: " + event.title}
                  className="relative flex h-[10.5rem] w-[42%] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-[1.5rem] border border-[#E9B84A]/25 bg-[#0E0A06]/85 p-4 transition-colors hover:border-[#E9B84A]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
                >
                  <span className="absolute left-4 top-4 rounded-full bg-[#E9B84A]/12 px-2.5 py-1 text-[0.7rem] font-semibold text-[#E0B04A]">
                    {label}
                  </span>
                  <h3 className="line-clamp-2 text-[1.02rem] font-semibold leading-snug text-[#F6EEDC]">
                    {event.title}
                  </h3>
                  <p className="mt-0.5 truncate text-[0.78rem] text-[#948A78]">
                    {event.eventType || "Your event"}
                  </p>
                </Link>
              );
            })
          )}
        </div>
      </section>

      <section id="today-quests" className="mt-9 scroll-mt-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-[1.3rem] font-semibold tracking-[-0.02em] text-[#F3EBD9]">
            Today&apos;s quests
          </h2>
          {todaysQuests.length > 3 && (
            <button
              type="button"
              onClick={() => navigate("/quests")}
              className="group -my-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 px-1 text-sm text-[#B7AB95] transition-colors hover:text-[#E9D9B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
            >
              View all
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                strokeWidth={1.8}
              />
            </button>
          )}
        </div>

        <div className="mt-4 overflow-hidden rounded-[1.5rem] border border-[#E9B84A]/25 bg-[#0D0905]/80">
          {todaysQuests.length === 0 ? (
            <div className="px-5 py-9 text-center">
              <p className="text-sm font-medium text-[#D8CDB6]">No quests for today</p>
              <p className="mt-1 text-xs text-[#8B8170]">Add one to start building momentum.</p>
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="vq-gold-button mt-4 inline-flex h-11 items-center justify-center rounded-full px-5 text-xs font-semibold"
              >
                Add a quest
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E9B84A]/12">
              {visibleQuests.map((task) => {
                const done = isQuestDone(task, today);

                return (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => toggleTaskComplete(task.id)}
                      aria-pressed={done}
                      aria-label={(done ? "Mark as not done: " : "Complete: ") + task.title}
                      className="group flex w-full items-center gap-3.5 px-4 py-4 text-left transition-colors hover:bg-white/[0.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E9B84A]/40"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "grid size-[22px] shrink-0 place-items-center rounded-full border transition-colors",
                          done
                            ? "border-[#E9B84A] bg-[#E9B84A] text-[#1A1204]"
                            : "border-[#E9B84A]/35 group-hover:border-[#E9B84A]/60"
                        )}
                      >
                        {done && <Check className="size-3.5" strokeWidth={3} />}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "block truncate text-[1.02rem] font-medium",
                            done
                              ? "text-[#8E8574] line-through decoration-[#8E8574]/40"
                              : "text-[#F4ECDB]"
                          )}
                        >
                          {task.title}
                        </span>
                        <span className="mt-0.5 block text-[0.72rem] text-[#8B8170]">
                          {FREQUENCY_LABEL[task.frequency] || "Daily"}
                        </span>
                      </span>

                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2.5 py-1 text-[0.68rem] font-semibold",
                          done
                            ? "bg-white/[0.04] text-[#7E7565]"
                            : "bg-[#E9B84A]/12 text-[#E0B04A]"
                        )}
                      >
                        +{task.xpReward}XP
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <NotificationsDialog
        open={notificationsOpen}
        onOpenChange={setNotificationsOpen}
        notifications={notifications}
      />

      <QuestDialog open={addOpen} onOpenChange={setAddOpen} />
      <EventDialog open={eventAddOpen} onOpenChange={setEventAddOpen} />

    </AppShell>
  );
}
