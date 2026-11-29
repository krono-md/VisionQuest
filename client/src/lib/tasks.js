import { todayISO, weekKey } from "./date";

// A weekly quest stays complete for the whole week; daily quests reset at midnight.
export function isTaskDone(task, today = todayISO()) {
  const completedDates = task.completedDates ?? [];

  if (task.frequency === "one-time") return completedDates.length > 0;
  if (task.frequency === "weekly") {
    const currentWeek = weekKey(today);
    return completedDates.some((date) => weekKey(date) === currentWeek);
  }
  return completedDates.includes(today);
}
