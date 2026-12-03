import { todayISO, weekKey } from "./date.js";

export function isTaskDone(task, today = null) {
  // Callers pass the user's local day; without one we fall back to this device's.
  if (typeof today !== "string") today = todayISO();
  const completedDates = task.completedDates ?? [];

  if (task.frequency === "one-time") return completedDates.length > 0;
  if (task.frequency === "weekly") {
    const currentWeek = weekKey(today);
    return completedDates.some((date) => weekKey(date) === currentWeek);
  }
  return completedDates.includes(today);
}

function urgencyRank(task, today) {
  if (isTaskDone(task, today)) return 2;
  if (
    task.frequency === "one-time" &&
    task.dueDate &&
    task.dueDate < today
  ) {
    return 0;
  }
  return 1;
}

export function sortTasksByUrgency(tasks, today = todayISO()) {
  return [...tasks].sort((a, b) => {
    const rank = urgencyRank(a, today) - urgencyRank(b, today);
    if (rank !== 0) return rank;

    if (urgencyRank(a, today) === 0) {
      return (a.dueDate || "").localeCompare(b.dueDate || "");
    }

    return 0;
  });
}
