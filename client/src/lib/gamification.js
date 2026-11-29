import { todayISO, isoDaysAgo, dayDiff, weekKey } from "./date.js";

export const XP_PER_LEVEL = 100;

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

export function levelProgress(xp) {
  return ((xp ?? 0) % XP_PER_LEVEL) / XP_PER_LEVEL;
}

export function xpToNextLevel(xp) {
  return XP_PER_LEVEL - ((xp ?? 0) % XP_PER_LEVEL);
}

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

export const HABIT_TARGETS = {
  daily: 3,
  weekly: 3,
};

export function habitInfo(task) {
  const target = HABIT_TARGETS[task?.frequency] ?? null;
  if (!target) return { isHabit: false, target: null, longest: 0 };

  const { longest } = computeStreak(
    task.completedDates ?? [],
    task.frequency
  );

  return {
    isHabit: longest >= target,
    target,
    longest,
  };
}

export const STREAK_MILESTONES = [
  { days: 3, name: "Warming Up" },
  { days: 7, name: "Week Warrior" },
  { days: 14, name: "On Fire" },
  { days: 30, name: "Unstoppable" },
  { days: 60, name: "Inferno" },
  { days: 100, name: "Century" },
];

export function completionCounts(tasks = []) {
  const counts = {};

  tasks.forEach((task) => {
    (task.completedDates ?? []).forEach((date) => {
      counts[date] = (counts[date] ?? 0) + 1;
    });
  });

  return counts;
}

export function computeActivityStreak(tasks = []) {
  return computeStreak(Object.keys(completionCounts(tasks)), "daily");
}

export function nextStreakMilestone(current = 0) {
  const next = STREAK_MILESTONES.find((milestone) => milestone.days > current) ?? null;

  if (!next) {
    return {
      next: null,
      remaining: 0,
      progress: 1,
      previous: STREAK_MILESTONES[STREAK_MILESTONES.length - 1].days,
    };
  }

  const previous =
    [...STREAK_MILESTONES]
      .reverse()
      .find((milestone) => milestone.days <= current)?.days ?? 0;

  return {
    next,
    remaining: next.days - current,
    progress: (current - previous) / (next.days - previous),
    previous,
  };
}

export const BADGES = [
  { id: "first-task", name: "First Step", description: "Complete your first task" },
  { id: "streak-3", name: "Warming Up", description: "Reach a 3-day streak" },
  { id: "streak-7", name: "Week Warrior", description: "Reach a 7-day streak" },
  { id: "streak-30", name: "Unstoppable", description: "Reach a 30-day streak" },
  { id: "level-5", name: "Adventurer", description: "Reach level 5" },
  { id: "level-10", name: "Legend", description: "Reach level 10" },
  { id: "tasks-10", name: "Task Machine", description: "Complete 10 tasks" },
  { id: "tasks-50", name: "Taskmaster", description: "Complete 50 tasks" },
  { id: "first-event", name: "Planner", description: "Create your first event" },
  { id: "event-ready", name: "Event Ready", description: "Finish an event checklist" },
];

export function badgeById(id) {
  return BADGES.find((b) => b.id === id);
}

function totalCompletions(tasks) {
  return tasks.reduce((sum, t) => sum + (t.completedDates?.length ?? 0), 0);
}

function bestStreak(tasks) {
  return computeActivityStreak(tasks).longest;
}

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
