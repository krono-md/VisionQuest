import { dayDiff, todayISO } from "./date";

export function relativeDayLabel(iso, today = todayISO()) {
  const days = dayDiff(today, iso);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return "In " + days + "d";
}

function isTaskDone(task, today) {
  if (task.frequency === "one-time") return task.completedDates.length > 0;
  return task.completedDates.includes(today);
}

export function buildNotifications(tasks, events) {
  const today = todayISO();

  const remainingQuests = tasks.filter((task) => {
    if (task.frequency === "one-time" && task.dueDate && task.dueDate > today) return false;
    return !isTaskDone(task, today);
  }).length;

  const nextEvent = [...events]
    .filter((event) => {
      const end = event.endDate || event.startDate;
      return Boolean(end && end >= today);
    })
    .sort((a, b) => (a.startDate || "").localeCompare(b.startDate || ""))[0];

  const notifications = [];
  if (remainingQuests > 0) {
    notifications.push({
      id: "quests",
      title:
        remainingQuests +
        (remainingQuests === 1 ? " quest left today" : " quests left today"),
      body: "A few small wins still on the board.",
    });
  }
  if (nextEvent) {
    notifications.push({
      id: "event",
      title: "Next up: " + nextEvent.title,
      body:
        (nextEvent.eventType || "Event") +
        " · " +
        ((nextEvent.startDate || nextEvent.endDate) < today
          ? "Happening now"
          : relativeDayLabel(nextEvent.startDate || nextEvent.endDate, today)),
    });
  }

  return notifications;
}
