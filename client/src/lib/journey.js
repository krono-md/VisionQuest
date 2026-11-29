import { todayISO } from "@/lib/date";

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
    name: "Pebble",
    description: "Round, steady, and impossible to rush.",
    accent: "#E9B84A",
    body: "#17110A",
    rim: "#D7B15A",
    unlockAt: null,
  },
  {
    id: "wedge",
    name: "Wedge",
    description: "All forward lean, no wasted motion.",
    accent: "#D99A63",
    body: "#1B120B",
    rim: "#C89255",
    unlockAt: null,
  },
  {
    id: "pillar",
    name: "Pillar",
    description: "Tall, quiet, and built for the long road.",
    accent: "#AEB58B",
    body: "#15140C",
    rim: "#A3A77D",
    unlockAt: null,
  },
  {
    id: "scout",
    name: "Scout",
    description: "Quick feet and a habit of getting there first.",
    accent: "#D8B36A",
    body: "#161008",
    rim: "#CBA65C",
    unlockAt: null,
  },
  {
    id: "stack",
    name: "Stack",
    description: "A little lopsided, a lot of momentum.",
    accent: "#B88A5A",
    body: "#181009",
    rim: "#C49B68",
    unlockAt: 10000,
  },
  {
    id: "totem",
    name: "Totem",
    description: "A carved-out silhouette with a heavy stride.",
    accent: "#9C8AA6",
    body: "#14100F",
    rim: "#A995B3",
    unlockAt: 35000,
  },
];

export const MILESTONES = [
  { meters: 5000, name: "First Steps" },
  { meters: 10000, name: "Trailhead", unlocks: "stack" },
  { meters: 20000, name: "Wanderer" },
  { meters: 35000, name: "Pathfinder", unlocks: "totem" },
  { meters: 55000, name: "Long Haul" },
  { meters: 80000, name: "Horizon" },
];

const CHARACTER_LOOKUP = new Map(CHARACTERS.map((character) => [character.id, character]));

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

export function unlockedCharacterIds(totalMeters = 0) {
  return CHARACTERS.filter((character) => !character.unlockAt || totalMeters >= character.unlockAt).map(
    (character) => character.id
  );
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
  return user?.journey ?? { characterId: DEFAULT_CHARACTER_ID, awards: {}, initialized: true };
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
  return { characterId: DEFAULT_CHARACTER_ID, awards: {}, initialized: true };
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
    const unlocked = unlockedCharacterIds(total);
    const characterId = unlocked.includes(existing?.characterId)
      ? existing.characterId
      : DEFAULT_CHARACTER_ID;

    return {
      ...user,
      journey: {
        characterId,
        awards,
        initialized: true,
      },
    };
  });

  return { ...data, users };
}
