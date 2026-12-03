import { dayDiff, formatDate, formatRange, todayISO } from "./date";
import { computeActivityStreak } from "./gamification";
import { isTaskDone } from "./tasks";

const EVENT_WINDOW_DAYS = 14;
const DUE_SOON_DAYS = 7;
const MAX_EVENTS = 4;

function questCount(count) {
  return count + (count === 1 ? " quest" : " quests");
}

function shortList(titles, max = 2) {
  if (titles.length <= max) return titles.join(", ");
  return titles.slice(0, max).join(", ") + " +" + (titles.length - max);
}

function pastWords(days) {
  return days === 1 ? "yesterday" : days + " days ago";
}

export function relativeDayLabel(iso, today = null) {
  if (typeof today !== "string") today = todayISO();
  const days = dayDiff(today, iso);
  if (days <= 0) return "Today";
  if (days === 1) return "Tomorrow";
  return "In " + days + "d";
}

function eventTiming(days, started) {
  if (days === 0) return "Today";
  if (started) return "Now";
  if (days === 1) return "Tomorrow";
  return "In " + days + "d";
}

export function buildNotifications(tasks = [], events = [], today = null) {
  // `today` is the user's local day so overdue and due-today agree with quests.
  if (typeof today !== "string") today = todayISO();
  const openTasks = tasks.filter((task) => !isTaskDone(task, today));
  const leading = [];
  const upcoming = [];

  const overdue = openTasks
    .filter(
      (task) =>
        task.frequency === "one-time" &&
        task.dueDate &&
        task.dueDate < today
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  if (overdue.length) {
    const oldest = Math.abs(dayDiff(today, overdue[0].dueDate));
    leading.push({
      id: "overdue",
      kind: "overdue",
      title:
        overdue.length === 1
          ? overdue[0].title
          : `${questCount(overdue.length)} overdue`,
      detail:
        overdue.length === 1
          ? `Was due ${pastWords(oldest)}`
          : shortList(overdue.map((task) => task.title)),
      meta: oldest + "d late",
      to: "/quests",
      attention: true,
    });
  }

  const todayOpen = openTasks.filter((task) => {
    if (task.frequency === "daily" || task.frequency === "weekly") return true;
    if (!task.dueDate) return true;
    return task.dueDate === today;
  });

  const dueToday = todayOpen.filter(
    (task) => task.frequency === "one-time" && task.dueDate === today
  ).length;
  const activeToday = tasks.some((task) =>
    (task.completedDates ?? []).includes(today)
  );
  const streak = computeActivityStreak(tasks, 0, today);
  const streakAtRisk =
    streak.current > 1 && !activeToday && todayOpen.length > 0;

  if (todayOpen.length) {
    const parts = [shortList(todayOpen.map((task) => task.title))];
    if (streakAtRisk) parts.push(`${streak.current}-day streak on the line`);

    leading.push({
      id: "today",
      kind: "today",
      title: `${questCount(todayOpen.length)} left today`,
      detail: parts.join(" · "),
      meta: "Today",
      to: "/quests",
      attention: streakAtRisk || dueToday > 0,
    });
  }

  const eventWindow = [...events]
    .filter((event) => {
      const start = event.startDate;
      const end = event.endDate || event.startDate;
      if (!start || !end) return false;
      return end >= today && dayDiff(today, start) <= EVENT_WINDOW_DAYS;
    })
    .sort((a, b) => (a.startDate || "").localeCompare(b.startDate || ""))
    .slice(0, MAX_EVENTS);

  eventWindow.forEach((event) => {
    const start = event.startDate;
    const end = event.endDate || start;
    const days = dayDiff(today, start);
    const started = start < today;
    const total = event.items?.length ?? 0;
    const done = event.items?.filter((item) => item.done).length ?? 0;
    const detail = [event.eventType || "Event", formatRange(start, end)];
    if (total > 0) detail.push(`${done}/${total} checked`);

    upcoming.push({
      id: `event-${event.id}`,
      kind: "event",
      title: event.title,
      detail: detail.join(" · "),
      meta: eventTiming(days, started),
      sortAt: Math.max(0, days),
      to: "/events",
      attention: started || days <= 3,
    });
  });

  const dueSoon = openTasks
    .filter((task) => {
      if (task.frequency !== "one-time" || !task.dueDate) return false;
      const days = dayDiff(today, task.dueDate);
      return days > 0 && days <= DUE_SOON_DAYS;
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  if (dueSoon.length) {
    const first = dueSoon[0];
    const days = dayDiff(today, first.dueDate);
    const nextDue = days === 1 ? "Tomorrow" : `In ${days}d`;

    upcoming.push({
      id: "due-soon",
      kind: "due-soon",
      title:
        dueSoon.length === 1
          ? first.title
          : `${questCount(dueSoon.length)} due soon`,
      detail:
        dueSoon.length === 1
          ? `Due ${formatDate(first.dueDate)}`
          : shortList(dueSoon.map((task) => task.title)),
      meta: nextDue,
      sortAt: days,
      to: "/quests",
      attention: false,
    });
  }

  upcoming.sort((a, b) => a.sortAt - b.sortAt);

  return [...leading, ...upcoming].map(({ sortAt, ...item }) => item);
}
