import { randomInt } from "node:crypto";

import { todayISO, weekKey } from "../../client/src/lib/date.js";
import {
  DAILY_COLLECTIBLE_CAP,
  addCollectible,
  collectiblesEarnedOn,
  rememberedCollectible,
  removeCollectibles,
  rollDrop,
} from "../../client/src/lib/collectibles.js";
import {
  computeActivityStreak,
  earnedBadgeIds,
  xpAwardedOn,
  xpEarnedOn,
} from "../../client/src/lib/gamification.js";
import { uid } from "../../client/src/lib/id.js";
import {
  activeBuff,
  addJourneyAward,
  buffedQuestAward,
  crossedMilestones,
  journeyOf,
  removeJourneyAwards,
  syncUnlockedCharacters,
  totalDistanceForUser,
  unlockedCharacterIdsFor,
} from "../../client/src/lib/journey.js";
import { isTaskDone } from "../../client/src/lib/tasks.js";
import { tasks as tasksTable, users as usersTable } from "./db.js";
import { HttpError } from "./http.js";

export function toUser(doc) {
  if (!doc) return null;
  return {
    id: doc._id,
    name: doc.name,
    email: doc.email,
    totalXP: doc.totalXP ?? 0,
    unlockedBadges: doc.unlockedBadges ?? [],
    preferences: doc.preferences ?? {},
    journey: doc.journey ?? journeyOf({}),
    collectibles: doc.collectibles ?? {},
    collectibleAwards: doc.collectibleAwards ?? {},
    collectibleHistory: doc.collectibleHistory ?? {},
    avatar: doc.avatar ?? null,
    today: doc.today ?? null,
    createdAt: doc.createdAt,
  };
}

export function toTask(doc) {
  if (!doc) return null;
  return {
    id: doc._id,
    userId: doc.userId,
    title: doc.title,
    description: doc.description ?? "",
    taskType: doc.taskType,
    frequency: doc.frequency,
    dueDate: doc.dueDate ?? null,
    xpReward: doc.xpReward,
    completedDates: doc.completedDates ?? [],
    xpAwards: doc.xpAwards ?? {},
    eventId: doc.eventId ?? null,
    createdAt: doc.createdAt,
  };
}

export function toEvent(doc) {
  if (!doc) return null;
  return {
    id: doc._id,
    userId: doc.userId,
    title: doc.title,
    eventType: doc.eventType,
    description: doc.description ?? "",
    startDate: doc.startDate ?? null,
    endDate: doc.endDate ?? null,
    items: doc.items ?? [],
    photos: doc.photos ?? [],
    coverPhotoId: doc.coverPhotoId ?? null,
    createdAt: doc.createdAt,
  };
}

export function syncBadges(user, tasks, events, { reconcile = false } = {}) {
  const earned = earnedBadgeIds({ user, tasks, events });
  const known = new Set(user.unlockedBadges ?? []);
  const fresh = earned.filter((id) => !known.has(id));
  if (reconcile) return { user: { ...user, unlockedBadges: earned }, fresh };
  if (!fresh.length) return { user, fresh };
  return { user: { ...user, unlockedBadges: [...(user.unlockedBadges ?? []), ...fresh] }, fresh };
}

export function toggleTask({ user, tasks, events, task, today = todayISO() }) {
  const alreadyDone = isTaskDone({ ...task, id: task._id }, today);
  const previousDates = task.completedDates ?? [];
  const xpAwards = { ...(task.xpAwards ?? {}) };
  let completedDates = previousDates;
  let removedDates = [];

  if (!alreadyDone) {
    completedDates = [...previousDates, today];
  } else if (task.frequency === "weekly") {
    const currentWeek = weekKey(today);
    completedDates = previousDates.filter((date) => weekKey(date) !== currentWeek);
    removedDates = previousDates.filter((date) => weekKey(date) === currentWeek);
  } else if (task.frequency === "daily") {
    completedDates = previousDates.filter((date) => date !== today);
    removedDates = previousDates.filter((date) => date === today);
  } else {
    completedDates = [];
    removedDates = [...previousDates];
  }

  removedDates.forEach((date) => {
    delete xpAwards[date];
  });

  const earnedToday = xpEarnedOn(tasks, today);
  const removedXp = removedDates.reduce((sum, date) => sum + xpAwardedOn(task, date), 0);
  const removedTodayXp = removedDates
    .filter((date) => date === today)
    .reduce((sum, date) => sum + xpAwardedOn(task, date), 0);

  const xpToday = {
    date: today,
    earned: alreadyDone
      ? Math.max(0, earnedToday - removedTodayXp)
      : earnedToday,
  };

  if (alreadyDone) {
    const unlockedBefore = unlockedCharacterIdsFor(user, tasks);
    const xpDelta =
      -removedXp +
      removedDates.reduce((sum, date) => sum + (task.xpAwardsBefore?.[date] ?? 0), 0);
    const nextTask = { ...task, completedDates, xpAwards };
    const allTasks = tasks.map((item) => (item._id === task._id ? nextTask : item));
    let nextUser = {
      ...user,
      totalXP: Math.max(0, (user.totalXP ?? 0) + xpDelta),
      xpToday,
    };
    const removedMeters = removedDates.reduce(
      (sum, date) => sum + (journeyOf(nextUser).awards?.[task._id]?.[date]?.meters ?? 0),
      0
    );
    nextUser = removeJourneyAwards(nextUser, task._id, removedDates);
    nextUser = removeCollectibles(nextUser, task._id, removedDates);
    nextUser = syncUnlockedCharacters(nextUser, allTasks, unlockedBefore);
    const { user: synced, fresh } = syncBadges(nextUser, allTasks, events, { reconcile: true });
    return {
      task: nextTask,
      user: synced,
      newBadges: fresh,
      lastAward: null,
      reopened: { xpDelta, removedMeters },
      activityAfter: null,
    };
  }

  const buff = activeBuff(user);
  const xpBase = Math.max(0, Number(task.xpReward) || 0);
  const boost = buffedQuestAward({
    task,
    earnedToday,
    streakDays: 0,
    buff,
  });
  const xpRequested = boost.xpRequested;
  const xpAwarded = boost.xpAwarded;
  xpAwards[today] = xpAwarded;
  xpToday.earned = earnedToday + xpAwarded;

  const nextTask = { ...task, completedDates, xpAwards };
  const allTasks = tasks.map((item) => (item._id === task._id ? nextTask : item));
  let nextUser = {
    ...user,
    totalXP: Math.max(0, (user.totalXP ?? 0) + xpAwarded),
    xpToday,
  };

  const activityAfter = computeActivityStreak(allTasks, buff.shield ?? 0).current;
  const award = buffedQuestAward({
    task,
    earnedToday,
    streakDays: activityAfter,
    buff,
  });
  const totalBefore = totalDistanceForUser(nextUser);
  if (award.meters > 0) {
    nextUser = addJourneyAward(nextUser, task._id, today, award);
  }
  const rememberedDrop = rememberedCollectible(user, task._id, today);
  const collectibleCapped =
    !rememberedDrop && collectiblesEarnedOn(user, today) >= DAILY_COLLECTIBLE_CAP;
  const drop = rememberedDrop ?? (collectibleCapped ? null : rollDrop(randomInt));
  if (drop) nextUser = addCollectible(nextUser, task._id, today, drop);
  const totalAfter = totalDistanceForUser(nextUser);
  const milestones = crossedMilestones(totalBefore, totalAfter);
  nextUser = syncUnlockedCharacters(nextUser, allTasks);
  const { user: synced, fresh } = syncBadges(nextUser, allTasks, events);

  return {
    task: nextTask,
    user: synced,
    newBadges: fresh,
    lastAward: {
      id: uid(),
      taskTitle: task.title,
      meters: award.meters,
      multiplier: award.multiplier,
      xpAwarded,
      xpRequested,
      xpBase,
      boostXpPct: award.boostXpPct,
      boostKmPct: award.boostKmPct,
      dailyXPBefore: earnedToday,
      dailyXPAfter: xpToday.earned,
      softCapped: xpAwarded < xpRequested,
      hardCapped: xpRequested > 0 && xpAwarded === 0,
      drop,
      collectibleCapped,
      totalBefore,
      totalAfter,
      milestone: milestones.length ? milestones[milestones.length - 1] : null,
      createdAt: Date.now(),
    },
    reopened: null,
    activityAfter,
  };
}

export function undoneAwards(task) {
  const previous = task?.completedDates ?? [];
  const earlier = task?.completedDatesBefore ?? [];
  const awards = task?.xpAwardsBefore ?? {};
  const xpAwards = {};

  for (const date of earlier) {
    const value = Number(awards[date] ?? 0);
    if (Number.isFinite(value) && value > 0) xpAwards[date] = value;
  }

  return { completedDates: [...earlier], xpAwards };
}

function deletionDiff(task, today) {
  const before = {
    dates: task?.completedDatesBefore ?? [],
    awards: task?.xpAwardsBefore ?? {},
  };
  const during = {
    dates: task?.completedDates ?? [],
    awards: task?.xpAwards ?? {},
  };

  const beforeXp = Object.values(before.awards).reduce((sum, n) => sum + (Number(n) || 0), 0);
  const duringXp = Object.values(during.awards).reduce((sum, n) => sum + (Number(n) || 0), 0);

  return {
    total: beforeXp - duringXp,
    today: (before.awards[today] ?? 0) - (during.awards[today] ?? 0),
    completed: before.dates.length - during.dates.length,
  };
}

export async function undoTaskDeletion({ userId, deleted: task, today = todayISO() }) {
  const { completedDates, xpAwards } = undoneAwards(task);
  const base = { ...task, completedDates, xpAwards };
  delete base.undo;
  delete base.completedDatesBefore;
  delete base.xpAwardsBefore;
  delete base.collectiblesBefore;

  const diff = deletionDiff(task, today);
  const changed = ["completedDates", "xpAwards"]
    .some((key) => JSON.stringify(task[key] ?? null) !== JSON.stringify(task[`${key}Before`] ?? null));

  for (let attempt = 0; attempt < 6; attempt++) {
    const user = await usersTable().findOne({ _id: userId });
    if (!user) throw new HttpError(401, "Your session expired. Sign in again.");

    const earned = user.xpToday?.date === today ? Math.max(0, Number(user.xpToday.earned) || 0) : 0;
    const state = toggleTask({
      user,
      tasks: [base],
      events: [],
      task: base,
      today,
    });

    const lostItems = Object.keys(task.collectiblesBefore ?? {}).filter(
      (itemId) => !user.collectibles?.[itemId] && !state.user.collectibles?.[itemId]
    );

    const patch = {
      totalXP: Math.max(0, Number(user.totalXP) || 0),
      xpToday: { date: today, earned },
      unlockedBadges: state.user.unlockedBadges,
      journey: state.user.journey,
      collectibles: user.collectibles ?? {},
      collectibleAwards: state.user.collectibleAwards,
      collectibleHistory: state.user.collectibleHistory,
      completedCount: Number(user.completedCount) || 0,
    };
    if (JSON.stringify(state.user.collectibles) !== JSON.stringify(user.collectibles ?? {})) {
      patch.totalXP += diff.total;
      patch.xpToday = { date: today, earned: Math.max(0, earned + diff.today) };
      patch.completedCount += diff.completed;
    }

    const claim = await usersTable().findOneAndUpdate(
      {
        _id: userId,
        totalXP: user.totalXP ?? 0,
        xpToday: user.xpToday ?? null,
        completedCount: user.completedCount,
      },
      { $set: patch },
      { returnDocument: "after" }
    );
    if (!claim) continue;

    const inserted = await tasksTable().findOneAndUpdate(
      { _id: task._id, userId, undo: { $exists: true } },
      {
        $set: { completedDates, xpAwards },
        $unset: {
          undo: "",
          completedDatesBefore: "",
          xpAwardsBefore: "",
          collectiblesBefore: "",
          toggleLock: "",
          toggleLockedAt: "",
        },
      },
      { returnDocument: "after" }
    );
    if (!inserted) throw new HttpError(410, "That undo has expired.");

    return {
      task: toTask(inserted),
      user: toUser(claim),
      newBadges: [],
      lastAward: null,
      reopened: null,
    };
  }

  throw new HttpError(409, "That quest is busy. Try again.");
}
