// Gamification rules — XP, levels, streaks, and badges
import { todayISO, isoDaysAgo, dayDiff, weekKey } from "./date.js";

export const XP_PER_LEVEL = 100;

// Default XP reward per task frequency (proposal: tasks earn XP)
export const DEFAULT_XP = {
  daily: 10,
  weekly: 25,
  "one-time": 20,
};

export const TASK_TYPES = ["routine", "habit", "event"];
export const FREQUENCIES = ["daily", "weekly", "one-time"];

export const EVENT_TYPES = [
  "Birthday",
  "Trip",
  "Exam",
  "Wedding",
  "Meeting",
  "Other",
];

export function levelFromXP(xp) {
  return Math.floor((xp ?? 0) / XP_PER_LEVEL) + 1;
}

// 0..1 progress toward the next level
export function levelProgress(xp) {
  return ((xp ?? 0) % XP_PER_LEVEL) / XP_PER_LEVEL;
}

export function xpToNextLevel(xp) {
  return XP_PER_LEVEL - ((xp ?? 0) % XP_PER_LEVEL);
}

// --- Streaks ---------------------------------------------------------------

function keysFor(dates, frequency) {
  const unique = [...new Set(dates)].sort();
  return frequency === "weekly" ? unique.map(weekKey) : unique;
}

function gapOk(prevKey, key, frequency) {
  if (frequency === "weekly") {
    return Number(key.split("W")[1]) - Number(prevKey.split("W")[1]) === 1;
  }
  return dayDiff(prevKey, key) === 1;
}

/**
 * Streak for a task. Daily/habit tasks count consecutive days;
 * weekly tasks count consecutive weeks with at least one completion.
 * The current streak only counts when the latest completion is today
 * or yesterday (this week / last week for weekly tasks).
 */
export function computeStreak(completedDates = [], frequency = "daily") {
  if (!completedDates.length) return { current: 0, longest: 0 };

  const keys = keysFor(completedDates, frequency);

  let longest = 1;
  let run = 1;
  for (let i = 1; i < keys.length; i++) {
    run = gapOk(keys[i - 1], keys[i], frequency) ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  const last = keys[keys.length - 1];
  const anchor =
    frequency === "weekly"
      ? weekKey(isoDaysAgo(7)) <= weekKey(todayISO()) && (last === weekKey(todayISO()) || last === weekKey(isoDaysAgo(7)))
      : last === todayISO() || last === isoDaysAgo(1);

  let current = 0;
  if (anchor) {
    current = 1;
    for (let i = keys.length - 1; i > 0; i--) {
      if (gapOk(keys[i - 1], keys[i], frequency)) current++;
      else break;
    }
  }

  return { current, longest: Math.max(longest, current) };
}

// --- Badges ----------------------------------------------------------------

export const BADGES = [
  { id: "first-task", name: "First Step", icon: "🚀", description: "Complete your first task" },
  { id: "streak-3", name: "Warming Up", icon: "🔥", description: "Reach a 3-day streak" },
  { id: "streak-7", name: "Week Warrior", icon: "⚡", description: "Reach a 7-day streak" },
  { id: "streak-30", name: "Unstoppable", icon: "🏆", description: "Reach a 30-day streak" },
  { id: "level-5", name: "Adventurer", icon: "🧭", description: "Reach level 5" },
  { id: "level-10", name: "Legend", icon: "👑", description: "Reach level 10" },
  { id: "tasks-10", name: "Task Machine", icon: "🛠️", description: "Complete 10 tasks" },
  { id: "tasks-50", name: "Taskmaster", icon: "🎯", description: "Complete 50 tasks" },
  { id: "first-event", name: "Planner", icon: "📅", description: "Create your first event" },
  { id: "event-ready", name: "Event Ready", icon: "✅", description: "Finish an event checklist" },
];

export function badgeById(id) {
  return BADGES.find((b) => b.id === id);
}

function totalCompletions(tasks) {
  return tasks.reduce((sum, t) => sum + (t.completedDates?.length ?? 0), 0);
}

function bestStreak(tasks) {
  return tasks.reduce((max, t) => {
    const { longest } = computeStreak(t.completedDates ?? [], t.frequency);
    return Math.max(max, longest);
  }, 0);
}

/**
 * Evaluate every badge condition against the current user, tasks, and events.
 * Returns the ids of badges the user now qualifies for.
 */
export function earnedBadgeIds({ user, tasks, events }) {
  const earned = new Set();
  const completions = totalCompletions(tasks);
  const streak = bestStreak(tasks);
  const level = levelFromXP(user.totalXP);

  if (completions >= 1) earned.add("first-task");
  if (completions >= 10) earned.add("tasks-10");
  if (completions >= 50) earned.add("tasks-50");
  if (streak >= 3) earned.add("streak-3");
  if (streak >= 7) earned.add("streak-7");
  if (streak >= 30) earned.add("streak-30");
  if (level >= 5) earned.add("level-5");
  if (level >= 10) earned.add("level-10");
  if (events.length >= 1) earned.add("first-event");
  if (events.some((e) => e.items?.length > 0 && e.items.every((i) => i.done))) {
    earned.add("event-ready");
  }

  return [...earned];
}
