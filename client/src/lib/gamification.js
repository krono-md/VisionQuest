import { todayISO, isoDaysAgo, dayDiff, weekKey, toISO } from "./date.js";
import { collectibleById, rarityRank } from "./collectibles.js";

export const XP_PER_LEVEL = 100;

export const DEFAULT_XP = {
  daily: 10,
  weekly: 25,
  "one-time": 20,
};

export const XP_REWARD_BOUNDS = {
  daily: { min: 5, max: 20 },
  weekly: { min: 10, max: 50 },
  "one-time": { min: 10, max: 50 },
};

export const DAILY_XP_FULL_CAP = 150;
export const DAILY_XP_HARD_CAP = 300;
export const HARD_CAP_FLOOR = 0.5;

export function clampXpReward(frequency, value) {
  const fallback = DEFAULT_XP[frequency] ?? 10;
  const bounds = XP_REWARD_BOUNDS[frequency];
  const xp = Number(value);
  const reward = Number.isFinite(xp) && xp > 0 ? Math.round(xp) : fallback;
  if (!bounds) return Math.min(Math.max(reward, 1), DAILY_XP_HARD_CAP);
  return Math.min(Math.max(reward, bounds.min), bounds.max);
}

export function dailyXpAward(baseXp, earnedToday = 0, caps = null) {
  const fullCap = Math.max(1, Number(caps?.full) || DAILY_XP_FULL_CAP);
  const hardCap = Math.max(fullCap, Number(caps?.hard) || DAILY_XP_HARD_CAP);
  const base = Math.max(0, Math.round(Number(baseXp) || 0));
  const earned = Math.max(0, Number(earnedToday) || 0);
  if (!base || earned >= hardCap) return 0;


  const full = Math.max(0, Math.min(base, fullCap - earned));
  const remaining = base - full;
  const minimum = Math.min(base, Math.round(base * HARD_CAP_FLOOR));
  const softRoom = Math.max(0, hardCap - (earned + full));
  const soft = Math.min(Math.max(remaining, minimum), softRoom);

  return Math.min(
    hardCap,
    Math.max(0, Math.round(full + soft))
  );
}

export function xpAwardedOn(task, date) {
  const recorded = task?.xpAwards?.[date];
  if (Number.isFinite(Number(recorded))) return Math.max(0, Number(recorded));
  return (task?.completedDates ?? []).includes(date)
    ? Math.max(0, Number(task?.xpReward) || 0)
    : 0;
}

export function xpEarnedOn(tasks = [], date) {
  return tasks.reduce((total, task) => total + xpAwardedOn(task, date), 0);
}

export function dailyXpEarned(user, tasks = [], date) {
  const recorded =
    user?.xpToday?.date === date ? Math.max(0, Number(user.xpToday.earned) || 0) : 0;
  return Math.max(recorded, xpEarnedOn(tasks, date));
}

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
    return dayDiff(weekStartISO(prevKey), weekStartISO(key)) === 7;
  }
  return dayDiff(prevKey, key) === 1;
}

const WEEK_KEY_PATTERN = /^(\d{4})-W(\d{2})$/;

function weekStartISO(weekKeyValue) {
  const match = WEEK_KEY_PATTERN.exec(weekKeyValue ?? "");
  if (!match) return weekKeyValue;
  const jan4 = new Date(Date.UTC(Number(match[1]), 0, 4, 12));
  const jan4Day = (jan4.getUTCDay() + 6) % 7;
  const monday = new Date(jan4.getTime() - jan4Day * 86400000 + (Number(match[2]) - 1) * 7 * 86400000);
  return monday.toISOString().slice(0, 10);
}

export function computeStreak(completedDates = [], frequency = "daily", today = undefined) {
  if (!completedDates.length) return { current: 0, longest: 0 };

  const keys = keysFor(completedDates, frequency);

  let longest = 1;
  let run = 1;
  for (let i = 1; i < keys.length; i++) {
    run = gapOk(keys[i - 1], keys[i], frequency) ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  const todayKey = typeof today === "string" ? today : todayISO();
  const last = keys[keys.length - 1];
  const anchor =
    frequency === "weekly"
      ? weekStartISO(last) >= weekStartISO(weekKey(isoDaysAgo(7, todayKey)))
      : last === todayKey || last === isoDaysAgo(1, todayKey);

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

export function completedQuestCount(tasks = []) {
  return tasks.reduce((total, task) => total + (task.completedDates ?? []).length, 0);
}

function forgivenDays(days, allow = 0) {
  if (allow <= 0 || days.length < 2) return days;
  const sorted = [...new Set(days)].sort();
  const fillable = [];
  for (let i = 1; i < sorted.length; i += 1) {
    const missing = dayDiff(sorted[i - 1], sorted[i]) - 1;
    if (missing === 1) {
      const d = new Date(`${sorted[i - 1]}T12:00:00`);
      d.setDate(d.getDate() + 1);
      fillable.push(toISO(d));
    }
  }
  const filled = new Set(sorted);
  for (let i = fillable.length - 1; i >= 0 && allow > 0; i -= 1) {
    filled.add(fillable[i]);
    allow -= 1;
  }
  return [...filled].sort();
}

export function computeActivityStreak(tasks = [], forgiveGaps = 0, today = undefined) {
  return computeStreak(forgivenDays(Object.keys(completionCounts(tasks)), forgiveGaps), "daily", today);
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
  { id: "first-photo", name: "Shutterbug", description: "Add your first photo to an event album" },
  { id: "collector-10", name: "Pack Rat", description: "Collect 10 trail items" },
  { id: "rare-finder", name: "Rare Air", description: "Find a rare item or better" },
  { id: "legend-finder", name: "Legend Hunter", description: "Find a legendary item" },
  { id: "mythic-finder", name: "Mythic Bearer", description: "Find a mythic item" },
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
  if (events.some((e) => (e.photos?.length ?? 0) > 0)) earned.add("first-photo");

  const owned = Object.entries(user.collectibles ?? {})
    .filter(([, count]) => Number(count) > 0)
    .map(([id]) => collectibleById(id))
    .filter(Boolean);
  const ownedTotal = owned.reduce(
    (sum, item) => sum + (Number(user.collectibles?.[item.id]) || 0),
    0
  );
  if (ownedTotal >= 10) earned.add("collector-10");
  if (owned.some((item) => rarityRank(item.rarity) >= rarityRank("rare"))) earned.add("rare-finder");
  if (owned.some((item) => rarityRank(item.rarity) >= rarityRank("legendary"))) earned.add("legend-finder");
  if (owned.some((item) => item.rarity === "mythic")) earned.add("mythic-finder");

  return [...earned];
}
