import { todayISO } from "./date.js";

import {
  DAILY_XP_FULL_CAP,
  DAILY_XP_HARD_CAP,
  completedQuestCount,
  computeActivityStreak,
  dailyXpAward,
} from "./gamification.js";

export const DEFAULT_CHARACTER_ID = "pebble";
export const METERS_PER_XP = 40;
export const MAX_QUEST_XP = 50;
export const TYPE_WEIGHT = {
  habit: 1,
  routine: 1.15,
  event: 1.3,
};

export const CHARACTERS = [
  {
    id: "pebble",
    name: "Lalo",
    description: "Chill guy who loves chicken",
    body: "#0A0704",
    buffName: "Lucky Step",
    buff: { xpBoost: 0.05 },
    unlock: null,
  },
  {
    id: "wedge",
    name: "Steve",
    description: "Conquers the unknown",
    body: "#0B0803",
    buffName: "Long Stride",
    buff: { kmBoost: 0.06 },
    unlock: { distance: 5000 },
  },
  {
    id: "pillar",
    name: "Alex",
    description: "Explores and thrives to be the best",
    body: "#090704",
    buffName: "Discipline",
    buff: { capBoost: 30 },
    unlock: { quests: 30 },
  },
  {
    id: "scout",
    name: "Makkari",
    description: "Running young, and wild, and free",
    body: "#0B0704",
    buffName: "Windbreaker",
    buff: { shield: 1 },
    unlock: { streak: 7 },
  },
  {
    id: "stack",
    name: "Zombieman",
    description: "The hunt never ends",
    body: "#0A0603",
    buffName: "Momentum",
    buff: { xpBoost: 0.1, kmBoost: 0.08 },
    unlock: { distance: 30000 },
  },
  {
    id: "totem",
    name: "Ultron",
    description: "World conquest",
    body: "#080503",
    buffName: "Golden Touch",
    buff: { xpBoost: 0.15, kmBoost: 0.12, shield: 2 },
    unlock: { distance: 50000, streak: 30 },
  },
];

export const MILESTONES = [
  { meters: 5000, name: "First Steps" },
  { meters: 10000, name: "Trailhead" },
  { meters: 20000, name: "Wanderer" },
  { meters: 35000, name: "Pathfinder" },
  { meters: 55000, name: "Long Haul" },
  { meters: 80000, name: "Horizon" },
];

const CHARACTER_LOOKUP = new Map(CHARACTERS.map((character) => [character.id, character]));
const CHARACTER_IDS = new Set(CHARACTERS.map((character) => character.id));

export function characterById(id) {
  return CHARACTER_LOOKUP.get(id) ?? CHARACTER_LOOKUP.get(DEFAULT_CHARACTER_ID);
}

export function baseDistanceForTask(task) {
  const xp = Math.min(Math.max(Number(task?.xpReward) || 0, 0), MAX_QUEST_XP);
  const weight = TYPE_WEIGHT[task?.taskType] ?? 1;
  return Math.round((xp * METERS_PER_XP * weight) / 10) * 10;
}

export function distanceMultiplier(streakDays) {
  if (streakDays >= 30) return 2;
  if (streakDays >= 14) return 1.75;
  if (streakDays >= 7) return 1.5;
  if (streakDays >= 3) return 1.25;
  return 1;
}

export function distanceForTask(task, streakDays = 0) {
  return Math.round((baseDistanceForTask(task) * distanceMultiplier(streakDays)) / 10) * 10;
}

export function awardForTask(task, multiplier = 1, legacy = false) {
  return {
    meters: Math.round((baseDistanceForTask(task) * multiplier) / 10) * 10,
    multiplier,
    ...(legacy ? { legacy: true } : {}),
  };
}

export function formatDistance(meters) {
  const safe = Math.max(0, Math.round(Number(meters) || 0));
  const km = safe / 1000;
  const digits = km < 100 ? 1 : 0;
  return `${km.toFixed(digits)} km`;
}

export function formatDistanceGain(meters) {
  return `+${formatDistance(meters)}`;
}

export function unlockedCharacterIds(stats = {}, saved = []) {
  const savedIds = new Set(Array.isArray(saved) ? saved : []);
  return CHARACTERS.filter(
    (character) => savedIds.has(character.id) || meetsUnlock(character.unlock, stats)
  ).map((character) => character.id);
}

export function characterStats({ user, tasks = [] } = {}) {
  return {
    meters: totalDistanceForUser(user),
    quests: completedQuestCount(tasks),
    // Longest streaks are day-independent, so no "today" is needed here.
    streak: computeActivityStreak(tasks, 0, null).longest,
  };
}

export function unlockedCharacterIdsFor(user, tasks = []) {
  const journey = journeyOf(user);
  return unlockedCharacterIds(characterStats({ user, tasks }), [
    ...(Array.isArray(journey.unlocked) ? journey.unlocked : []),
    journey.characterId,
  ]);
}

export function syncUnlockedCharacters(user, tasks = [], extra = []) {
  const journey = journeyOf(user);
  const ids = new Set([
    ...unlockedCharacterIdsFor(user, tasks),
    ...(Array.isArray(extra) ? extra : []),
  ]);
  const unlocked = CHARACTERS.filter((character) => ids.has(character.id)).map(
    (character) => character.id
  );
  const current = Array.isArray(journey.unlocked) ? journey.unlocked : [];
  if (
    unlocked.length === current.length &&
    unlocked.every((characterId, index) => characterId === current[index])
  ) {
    return user;
  }
  return { ...user, journey: { ...journey, unlocked } };
}

export function meetsUnlock(unlock, stats = {}) {
  if (!unlock) return true;
  if (unlock.distance && (stats.meters ?? 0) < unlock.distance) return false;
  if (unlock.quests && (stats.quests ?? 0) < unlock.quests) return false;
  if (unlock.streak && (stats.streak ?? 0) < unlock.streak) return false;
  return true;
}

const UNLOCK_LABEL = {
  distance: (value, target) => `${formatDistance(value)} / ${formatDistance(target)}`,
  quests: (value, target) => `${value} / ${target} quests`,
  streak: (value, target) => `${value} / ${target} day streak`,
};

export function unlockProgress(unlock, stats = {}) {
  if (!unlock) return { met: true, ratio: 1, label: "Unlocked from the start" };
  const labels = [];
  let met = true;
  let ratio = 1;
  for (const [key, target] of Object.entries(unlock)) {
    const value = key === "distance" ? stats.meters ?? 0 : key === "quests" ? stats.quests ?? 0 : stats.streak ?? 0;
    const keyMet = value >= target;
    met = met && keyMet;
    ratio = Math.min(ratio, Math.min(1, value / target));
    labels.push(UNLOCK_LABEL[key](value, target));
  }
  return { met, ratio, label: labels.join(" · ") };
}

export function activeBuff(user) {
  return characterById(journeyOf(user)?.characterId)?.buff ?? {};
}

export function userActivityStreak(user, tasks = [], today = user?.today) {
  return computeActivityStreak(tasks, activeBuff(user).shield ?? 0, today);
}

export function buffText(character) {
  const buff = character?.buff ?? {};
  const parts = [];
  if (buff.xpBoost) parts.push(`+${Math.round(buff.xpBoost * 100)}% XP`);
  if (buff.kmBoost) parts.push(`+${Math.round(buff.kmBoost * 100)}% km`);
  if (buff.capBoost) parts.push(`+${buff.capBoost} daily XP cap`);
  if (buff.shield) parts.push(`Streak shield x${buff.shield}`);
  return parts.join(" · ") || "No bonus";
}

export function buffedQuestAward({ task, earnedToday = 0, streakDays = 0, buff = {} }) {
  const xpRequested = Math.round(
    Math.max(0, Number(task?.xpReward) || 0) * (1 + (buff.xpBoost ?? 0))
  );
  const xpAwarded = dailyXpAward(
    xpRequested,
    earnedToday,
    buff.capBoost
      ? { full: DAILY_XP_FULL_CAP + buff.capBoost, hard: DAILY_XP_HARD_CAP + buff.capBoost }
      : null
  );
  const award = awardForTask({ ...task, xpReward: xpAwarded }, distanceMultiplier(streakDays));
  return {
    xpAwarded,
    xpRequested,
    meters: Math.round((award.meters * (1 + (buff.kmBoost ?? 0))) / 10) * 10,
    multiplier: award.multiplier,
    boostXpPct: Math.round((buff.xpBoost ?? 0) * 100),
    boostKmPct: Math.round((buff.kmBoost ?? 0) * 100),
  };
}

export function nextMilestone(totalMeters = 0) {
  const reached = MILESTONES.filter((milestone) => totalMeters >= milestone.meters);
  const previous = reached.length ? reached[reached.length - 1] : null;
  const next = MILESTONES.find((milestone) => totalMeters < milestone.meters) ?? null;
  const start = previous?.meters ?? 0;
  const target = next?.meters ?? start;
  const span = target - start;

  return {
    previous,
    next,
    progress: next && span > 0 ? Math.min(Math.max((totalMeters - start) / span, 0), 1) : 1,
    remaining: next ? Math.max(target - totalMeters, 0) : 0,
  };
}

export function crossedMilestones(before, after) {
  return MILESTONES.filter((milestone) => before < milestone.meters && after >= milestone.meters);
}

export function journeyOf(user) {
  return (
    user?.journey ?? {
      characterId: DEFAULT_CHARACTER_ID,
      awards: {},
      initialized: true,
      unlocked: [DEFAULT_CHARACTER_ID],
    }
  );
}

export function journeyAwards(user) {
  return journeyOf(user).awards ?? {};
}

export function totalDistanceForUser(user) {
  if (!user) return 0;
  return Object.values(journeyAwards(user)).reduce(
    (total, dates) =>
      total +
      Object.values(dates ?? {}).reduce(
        (sum, award) => sum + (Number(award?.meters) > 0 ? Number(award.meters) : 0),
        0
      ),
    0
  );
}

export function todayDistanceForUser(user, date = todayISO()) {
  if (!user) return 0;
  return Object.values(journeyAwards(user)).reduce(
    (total, dates) => total + (Number(dates?.[date]?.meters) > 0 ? Number(dates[date].meters) : 0),
    0
  );
}

export function addJourneyAward(user, taskId, date, award) {
  const journey = journeyOf(user);
  const taskAwards = journey.awards?.[taskId] ?? {};
  if (taskAwards[date]) return user;

  return {
    ...user,
    journey: {
      ...journey,
      awards: {
        ...journey.awards,
        [taskId]: { ...taskAwards, [date]: award },
      },
    },
  };
}

export function removeJourneyAwards(user, taskId, dates) {
  const journey = journeyOf(user);
  const taskAwards = journey.awards?.[taskId];
  if (!taskAwards) return user;

  const removed = new Set(dates);
  const nextTaskAwards = Object.fromEntries(
    Object.entries(taskAwards).filter(([date]) => !removed.has(date))
  );
  const awards = { ...journey.awards };

  if (Object.keys(nextTaskAwards).length) {
    awards[taskId] = nextTaskAwards;
  } else {
    delete awards[taskId];
  }

  return { ...user, journey: { ...journey, awards } };
}

export function createJourney() {
  return {
    characterId: DEFAULT_CHARACTER_ID,
    awards: {},
    initialized: true,
    unlocked: [DEFAULT_CHARACTER_ID],
  };
}

function normalizedAwards(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};

  return Object.fromEntries(
    Object.entries(raw)
      .filter(([, dates]) => dates && typeof dates === "object" && !Array.isArray(dates))
      .map(([taskId, dates]) => [
        taskId,
        Object.fromEntries(
          Object.entries(dates).filter(
            ([, award]) => award && Number.isFinite(Number(award.meters)) && Number(award.meters) > 0
          )
        ),
      ])
      .filter(([, dates]) => Object.keys(dates).length > 0)
  );
}

export function ensureJourneyData(data) {
  if (!data || !Array.isArray(data.users)) return data;

  const users = data.users.map((user) => {
    const existing = user.journey;
    const tasks = (data.tasks ?? []).filter((task) => task.userId === user.id);
    const awards = normalizedAwards(existing?.awards);

    if (!existing?.initialized) {
      tasks.forEach((task) => {
        const taskAwards = awards[task.id] ?? {};
        [...new Set(task.completedDates ?? [])].forEach((date) => {
          if (!taskAwards[date]) {
            taskAwards[date] = awardForTask(task, 1, true);
          }
        });
        if (Object.keys(taskAwards).length) awards[task.id] = taskAwards;
      });
    }

    const total = Object.values(awards).reduce(
      (sum, dates) =>
        sum + Object.values(dates).reduce((dateSum, award) => dateSum + Number(award.meters), 0),
      0
    );
    const savedUnlocked = Array.isArray(existing?.unlocked) ? existing.unlocked : [];
    const characterId = CHARACTER_IDS.has(existing?.characterId)
      ? existing.characterId
      : DEFAULT_CHARACTER_ID;
    const unlocked = unlockedCharacterIds(
      {
        meters: total,
        quests: completedQuestCount(tasks),
        streak: computeActivityStreak(tasks, 0, null).longest,
      },
      [...savedUnlocked, characterId]
    );

    return {
      ...user,
      journey: {
        characterId,
        awards,
        initialized: true,
        unlocked,
      },
    };
  });

  return { ...data, users };
}
