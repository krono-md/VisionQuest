import { todayISO, weekKey } from "../../client/src/lib/date.js";
import {
  computeActivityStreak,
  dailyXpAward,
  earnedBadgeIds,
  xpAwardedOn,
  xpEarnedOn,
} from "../../client/src/lib/gamification.js";
import { uid } from "../../client/src/lib/id.js";
import {
  DEFAULT_CHARACTER_ID,
  addJourneyAward,
  awardForTask,
  crossedMilestones,
  distanceMultiplier,
  journeyOf,
  removeJourneyAwards,
  totalDistanceForUser,
  unlockedCharacterIds,
} from "../../client/src/lib/journey.js";
import { isTaskDone } from "../../client/src/lib/tasks.js";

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
    avatar: doc.avatar ?? null,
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

export function syncBadges(user, tasks, events) {
  const earned = earnedBadgeIds({ user, tasks, events });
  const known = new Set(user.unlockedBadges ?? []);
  const fresh = earned.filter((id) => !known.has(id));
  if (!fresh.length) return { user, fresh };
  return { user: { ...user, unlockedBadges: [...(user.unlockedBadges ?? []), ...fresh] }, fresh };
}

// Mirrors the client toggle rule: completing adds today (weekly dedupes to one
// completion per ISO week), reopening removes the matching run. XP is awarded
// through a daily soft cap and snapshotted per date so edits cannot rewrite it.
export function toggleTask({ user, tasks, events, task }) {
  const today = todayISO();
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

  const earnedToday =
    user.xpToday?.date === today
      ? Math.max(0, Number(user.xpToday.earned) || 0)
      : xpEarnedOn(tasks, today);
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
    const xpDelta = -removedXp;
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
    if (!unlockedCharacterIds(totalDistanceForUser(nextUser)).includes(journeyOf(nextUser).characterId)) {
      nextUser = { ...nextUser, journey: { ...journeyOf(nextUser), characterId: DEFAULT_CHARACTER_ID } };
    }
    const { user: synced, fresh } = syncBadges(nextUser, allTasks, events);
    return {
      task: nextTask,
      user: synced,
      newBadges: fresh,
      lastAward: null,
      reopened: { xpDelta, removedMeters },
      activityAfter: null,
    };
  }

  const xpRequested = Math.max(0, Number(task.xpReward) || 0);
  const xpAwarded = dailyXpAward(xpRequested, earnedToday);
  xpAwards[today] = xpAwarded;
  xpToday.earned = earnedToday + xpAwarded;

  const nextTask = { ...task, completedDates, xpAwards };
  const allTasks = tasks.map((item) => (item._id === task._id ? nextTask : item));
  let nextUser = {
    ...user,
    totalXP: Math.max(0, (user.totalXP ?? 0) + xpAwarded),
    xpToday,
  };

  const activityAfter = computeActivityStreak(allTasks).current;
  const multiplier = distanceMultiplier(activityAfter);
  const award = awardForTask({ ...task, xpReward: xpAwarded }, multiplier);
  const totalBefore = totalDistanceForUser(nextUser);
  if (award.meters > 0) {
    nextUser = addJourneyAward(nextUser, task._id, today, award);
  }
  const totalAfter = totalDistanceForUser(nextUser);
  const milestones = crossedMilestones(totalBefore, totalAfter);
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
      dailyXPBefore: earnedToday,
      dailyXPAfter: xpToday.earned,
      softCapped: xpAwarded < xpRequested,
      hardCapped: xpRequested > 0 && xpAwarded === 0,
      totalBefore,
      totalAfter,
      milestone: milestones.length ? milestones[milestones.length - 1] : null,
      createdAt: Date.now(),
    },
    reopened: null,
    activityAfter,
  };
}
