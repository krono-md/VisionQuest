import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, Bell, Check } from "lucide-react";

import AppShell from "@/components/app-shell";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useApp } from "@/context/app-context";
import { dayDiff, greeting, isoDaysAgo, todayISO } from "@/lib/date";
import { DEFAULT_XP, levelFromXP, levelProgress } from "@/lib/gamification";
import { cn } from "@/lib/utils";

const FREQUENCY_LABEL = {
  daily: "Daily",
  weekly: "Weekly",
  "one-time": "One-time",
};

const FREQUENCY_OPTIONS = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "one-time", label: "Once" },
];

function isQuestDone(task, today) {
  if (task.frequency === "one-time") return task.completedDates.length > 0;
  return task.completedDates.includes(today);
}

function relativeDayLabel(iso, today) {
  const days = dayDiff(today, iso);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return "In " + days + "d";
}

function LevelRing({ level, progress }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  // Keep a sliver of gold visible at zero so the ring still reads as a ring.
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

function AddQuestDialog({ open, onOpenChange }) {
  const { addTask } = useApp();
  const [title, setTitle] = useState("");
  const [frequency, setFrequency] = useState("daily");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) return;
    setTitle("");
    setFrequency("daily");
    setError("");
  }, [open]);

  function handleSubmit(event) {
    event.preventDefault();
    const cleanTitle = title.trim();

    if (!cleanTitle) {
      setError("Give your quest a name.");
      return;
    }

    addTask({
      title: cleanTitle,
      taskType: frequency === "daily" ? "habit" : "routine",
      frequency,
      xpReward: DEFAULT_XP[frequency],
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] gap-0 rounded-[1.5rem] border-[#E9B84A]/20 bg-[#100C07] p-6 text-[#F6EEDC] sm:max-w-[22rem]">
        <DialogHeader>
          <DialogTitle className="text-[1.15rem] font-semibold tracking-[-0.01em] text-[#F7EFDD]">
            New quest
          </DialogTitle>
          <DialogDescription className="text-sm text-[#958A77]">
            One small step for today.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-5 grid gap-4">
          <div>
            <label htmlFor="quest-title" className="sr-only">
              Quest name
            </label>
            <input
              id="quest-title"
              type="text"
              autoFocus
              autoComplete="off"
              maxLength={80}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setError("");
              }}
              placeholder="e.g. Walk for 20 minutes"
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-[0.95rem] text-[#F6EEDC] outline-none transition-colors placeholder:text-[#6F6656] focus:border-[#E9B84A]/50 focus:ring-2 focus:ring-[#E9B84A]/20"
            />
            {error && (
              <p role="alert" className="mt-2 pl-1 text-xs text-[#E9A28C]">
                {error}
              </p>
            )}
          </div>

          <fieldset>
            <legend className="mb-2 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-[#8F8574]">
              Repeat
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {FREQUENCY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFrequency(option.value)}
                  aria-pressed={frequency === option.value}
                  className={cn(
                    "h-10 rounded-full border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50",
                    frequency === option.value
                      ? "border-[#E9B84A] bg-[#E9B84A] text-[#1A1204]"
                      : "border-white/10 bg-white/[0.03] text-[#B9AD97] hover:border-white/20 hover:text-[#F0E6D2]"
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            className="mt-1 h-12 w-full rounded-full border border-[#F2D27C]/15 bg-gradient-to-b from-[#A5811D] to-[#7A5808] text-base font-semibold text-[#120D02] shadow-[inset_0_1px_0_rgba(255,244,205,0.26),0_18px_40px_-18px_rgba(214,150,24,0.5)] transition-all duration-300 hover:from-[#B08A22] hover:to-[#856210] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#100C07]"
          >
            Add quest
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Dashboard() {
  const { currentUser, userTasks, userEvents, toggleTaskComplete, logout } = useApp();
  const navigate = useNavigate();

  const [activeNav, setActiveNav] = useState("home");
  const [eventsExpanded, setEventsExpanded] = useState(false);
  const [questsExpanded, setQuestsExpanded] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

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

  // A weekly response ratio: how many of this week's quests have been
  // touched at least once. One-time quests only count when due this week.
  const weekQuests = userTasks.filter((task) => {
    if (task.frequency === "daily" || task.frequency === "weekly") return true;
    return Boolean(task.dueDate && task.dueDate >= weekStart && task.dueDate <= today);
  });
  const weekCompleted = weekQuests.filter((task) =>
    task.completedDates.some((date) => date >= weekStart && date <= today)
  ).length;

  const level = levelFromXP(currentUser?.totalXP ?? 0);
  const progress = levelProgress(currentUser?.totalXP ?? 0);

  const upcomingEvents = [...userEvents]
    .filter((event) => event.startDate && event.startDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  const todaysQuests = userTasks.filter((task) => {
    if (task.frequency === "daily" || task.frequency === "weekly") return true;
    return !task.dueDate || task.dueDate <= today;
  });

  const visibleQuests = questsExpanded ? todaysQuests : todaysQuests.slice(0, 3);
  const remainingQuests = todaysQuests.filter((task) => !isQuestDone(task, today)).length;
  const nextEvent = upcomingEvents[0];
  const hasAlert = upcomingEvents.some((event) => dayDiff(today, event.startDate) <= 3);

  const notifications = [];
  if (remainingQuests > 0) {
    notifications.push({
      id: "quests",
      title: remainingQuests + (remainingQuests === 1 ? " quest left today" : " quests left today"),
      body: "A few small wins still on the board.",
    });
  }
  if (nextEvent) {
    notifications.push({
      id: "event",
      title: "Next up: " + nextEvent.title,
      body: (nextEvent.eventType || "Event") + " · " + relativeDayLabel(nextEvent.startDate, today),
    });
  }

  function handleNavigate(id) {
    if (id === "profile") {
      setActiveNav("profile");
      setProfileOpen(true);
      return;
    }

    setActiveNav(id);
    if (id === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const section = document.getElementById(
      id === "quests" ? "today-quests" : "upcoming-events"
    );
    section?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleLogout() {
    setProfileOpen(false);
    logout();
    navigate("/");
  }

  if (!currentUser) return <Navigate to="/login" replace />;

  return (
    <AppShell active={activeNav} onNavigate={handleNavigate} onAdd={() => setAddOpen(true)}>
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
        className="relative mt-8 overflow-hidden rounded-[1.75rem] border border-[#E9B84A]/25 bg-[#0F0B06]/80 p-5 shadow-[inset_0_1px_0_rgba(255,244,205,0.04)] sm:p-6"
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

      <section id="upcoming-events" className="mt-9 scroll-mt-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-[1.3rem] font-semibold tracking-[-0.02em] text-[#F3EBD9]">
            Upcoming Events
          </h2>
          {upcomingEvents.length > 2 && (
            <button
              type="button"
              onClick={() => setEventsExpanded((expanded) => !expanded)}
              className="group inline-flex shrink-0 items-center gap-1.5 pb-0.5 text-sm text-[#B7AB95] transition-colors hover:text-[#E9D9B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
            >
              {eventsExpanded ? "Show less" : "See all"}
              <ArrowRight
                className={cn(
                  "size-4 transition-transform duration-200 group-hover:translate-x-0.5",
                  eventsExpanded && "rotate-90"
                )}
                strokeWidth={1.8}
              />
            </button>
          )}
        </div>

        <div
          className={cn(
            eventsExpanded
              ? "mt-4 grid grid-cols-2 gap-3"
              : "no-scrollbar -mx-5 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:-mx-6 sm:px-6"
          )}
        >
          {upcomingEvents.length === 0 ? (
            <div className="flex h-[10.5rem] w-full flex-col justify-end rounded-[1.5rem] border border-dashed border-[#E9B84A]/20 bg-[#0E0A06]/60 p-4">
              <p className="text-[1.02rem] font-semibold text-[#EDE3CF]">Nothing planned yet</p>
              <p className="mt-1 text-[0.78rem] text-[#948A78]">
                Trips, exams, and birthdays will show up here.
              </p>
            </div>
          ) : (
            upcomingEvents.map((event) => (
              <article
                key={event.id}
                className={cn(
                  "relative flex h-[10.5rem] flex-col justify-end overflow-hidden rounded-[1.5rem] border border-[#E9B84A]/25 bg-[#0E0A06]/85 p-4",
                  !eventsExpanded && "w-[42%] shrink-0 snap-start"
                )}
              >
                <span className="absolute left-4 top-4 rounded-full bg-[#E9B84A]/12 px-2.5 py-1 text-[0.7rem] font-semibold text-[#E0B04A]">
                  {relativeDayLabel(event.startDate, today)}
                </span>
                <h3 className="line-clamp-2 text-[1.02rem] font-semibold leading-snug text-[#F6EEDC]">
                  {event.title}
                </h3>
                <p className="mt-0.5 truncate text-[0.78rem] text-[#948A78]">
                  {event.eventType || "Your event"}
                </p>
              </article>
            ))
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
              onClick={() => setQuestsExpanded((expanded) => !expanded)}
              className="group inline-flex shrink-0 items-center gap-1.5 pb-0.5 text-sm text-[#B7AB95] transition-colors hover:text-[#E9D9B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
            >
              {questsExpanded ? "Show less" : "View all"}
              <ArrowRight
                className={cn(
                  "size-4 transition-transform duration-200 group-hover:translate-x-0.5",
                  questsExpanded && "rotate-90"
                )}
                strokeWidth={1.8}
              />
            </button>
          )}
        </div>

        <div className="mt-4 overflow-hidden rounded-[1.5rem] border border-[#E9B84A]/25 bg-[#0D0905]/80">
          {todaysQuests.length === 0 ? (
            <div className="px-5 py-9 text-center">
              <p className="text-sm font-medium text-[#D8CDB6]">No quests for today</p>
              <p className="mt-1 text-xs text-[#8B8170]">Tap + to add your first quest.</p>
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

      <Dialog open={notificationsOpen} onOpenChange={setNotificationsOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] gap-0 rounded-[1.5rem] border-[#E9B84A]/20 bg-[#100C07] p-6 text-[#F6EEDC] sm:max-w-[22rem]">
          <DialogHeader>
            <DialogTitle className="text-[1.15rem] font-semibold tracking-[-0.01em] text-[#F7EFDD]">
              Notifications
            </DialogTitle>
            <DialogDescription className="text-sm text-[#958A77]">
              A quick look at what&apos;s next.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 grid gap-2">
            {notifications.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#E9B84A]/20 px-4 py-5 text-center text-sm text-[#958A77]">
                You&apos;re all caught up.
              </p>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#E9B84A]/15 bg-white/[0.02] px-4 py-3"
                >
                  <p className="text-sm font-medium text-[#F2E9D7]">{item.title}</p>
                  <p className="mt-0.5 text-xs text-[#8F8574]">{item.body}</p>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={profileOpen}
        onOpenChange={(open) => {
          setProfileOpen(open);
          if (!open) setActiveNav("home");
        }}
      >
        <DialogContent className="max-w-[calc(100%-2rem)] gap-0 rounded-[1.5rem] border-[#E9B84A]/20 bg-[#100C07] p-6 text-[#F6EEDC] sm:max-w-[22rem]">
          <DialogHeader>
            <DialogTitle className="text-[1.15rem] font-semibold tracking-[-0.01em] text-[#F7EFDD]">
              Profile
            </DialogTitle>
            <DialogDescription className="text-sm text-[#958A77]">
              Your quest log at a glance.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 flex items-center gap-3">
            <div className="grid size-12 shrink-0 place-items-center rounded-full border border-[#E9B84A]/30 bg-[#E9B84A]/10 text-lg font-semibold text-[#E9B84A]">
              {currentUser.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-[0.95rem] font-medium text-[#F6EEDC]">{currentUser.name}</p>
              <p className="truncate text-xs text-[#8F8574]">{currentUser.email}</p>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-3 gap-2">
            {[
              ["Level", level],
              ["Total XP", currentUser.totalXP],
              ["Badges", currentUser.unlockedBadges.length],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-2xl border border-white/10 bg-white/[0.02] px-3 py-3 text-center"
              >
                <dt className="text-[0.62rem] uppercase tracking-[0.12em] text-[#8F8574]">
                  {label}
                </dt>
                <dd className="mt-1 text-[1.05rem] font-semibold text-[#F2E9D7]">{value}</dd>
              </div>
            ))}
          </dl>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-5 h-11 w-full rounded-full border border-[#E9B84A]/20 text-sm font-medium text-[#D9CDB6] transition-colors hover:border-[#E9B84A]/40 hover:text-[#F6EEDC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
          >
            Log out
          </button>
        </DialogContent>
      </Dialog>

      <AddQuestDialog open={addOpen} onOpenChange={setAddOpen} />
    </AppShell>
  );
}
