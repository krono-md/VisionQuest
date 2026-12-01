import { todayISO, weekKey } from "../../client/src/lib/date.js";
import { computeActivityStreak, earnedBadgeIds } from "../../client/src/lib/gamification.js";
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
// completion per ISO week), reopening removes the matching run.
export function toggleTask({ user, tasks, events, task }) {
  const today = todayISO();
  const alreadyDone = isTaskDone({ ...task, id: task._id }, today);
  let completedDates = task.completedDates ?? [];
  let removedCount = 0;

  if (!alreadyDone) {
    completedDates = [...completedDates, today];
  } else if (task.frequency === "weekly") {
    const currentWeek = weekKey(today);
    completedDates = completedDates.filter((date) => weekKey(date) !== currentWeek);
    removedCount = (task.completedDates ?? []).length - completedDates.length;
  } else if (task.frequency === "daily") {
    completedDates = completedDates.filter((date) => date !== today);
    removedCount = (task.completedDates ?? []).length - completedDates.length;
  } else {
    completedDates = [];
    removedCount = (task.completedDates ?? []).length;
  }

  const xpDelta = alreadyDone
    ? -task.xpReward * Math.max(removedCount, 1)
    : task.xpReward;

  const nextTask = { ...task, completedDates };
  const allTasks = tasks.map((item) => (item._id === task._id ? nextTask : item));
  let nextUser = { ...user, totalXP: Math.max(0, (user.totalXP ?? 0) + xpDelta) };

  if (alreadyDone) {
    const removedDates = (task.completedDates ?? []).filter((date) => !completedDates.includes(date));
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

  const activityAfter = computeActivityStreak(allTasks).current;
  const multiplier = distanceMultiplier(activityAfter);
  const award = awardForTask(task, multiplier);
  const totalBefore = totalDistanceForUser(nextUser);
  nextUser = addJourneyAward(nextUser, task._id, today, award);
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
      totalBefore,
      totalAfter,
      milestone: milestones.length ? milestones[milestones.length - 1] : null,
      createdAt: Date.now(),
    },
    reopened: null,
    activityAfter,
  };
}
