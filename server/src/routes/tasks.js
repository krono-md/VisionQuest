import { Router } from "express";

import { requestTimeZone, userToday, withToday } from "../calendar.js";
import { MAX_ACTIVE_QUESTS } from "../config.js";
import { events, sessions, tasks, users } from "../db.js";
import { toTask, toUser, toggleTask, undoTaskDeletion } from "../domain.js";
import { HttpError, asText, route } from "../http.js";
import { requireAuth } from "../session.js";
import { dayJumpedBy, nextSessionState, zoneOffsetMinutes } from "../session-meta.js";
import { createUndoToken, undoTokenMatches } from "../tokens.js";
import { DEFAULT_XP, FREQUENCIES, TASK_TYPES, clampXpReward } from "../../../client/src/lib/gamification.js";
import { uid } from "../../../client/src/lib/id.js";

export const tasksRouter = Router();

tasksRouter.use(requireAuth);

const TOGGLE_LOCK_MS = 10_000;
const MAX_REWARD_MULTIPLE = 2;
const MAX_DAY_RESETS = 6;

async function acquireTaskToggleLock(taskId, userId) {
  const token = uid();
  const locked = await tasks().findOneAndUpdate(
    {
      _id: taskId,
      userId,
      $or: [
        { toggleLock: { $exists: false } },
        { toggleLock: null },
        { toggleLockedAt: { $lt: new Date(Date.now() - TOGGLE_LOCK_MS) } },
      ],
    },
    { $set: { toggleLock: token, toggleLockedAt: new Date() } },
    { returnDocument: "after" }
  );

  if (locked) return { task: locked, token };

  const exists = await tasks().findOne(
    { _id: taskId, userId },
    { projection: { _id: 1 } }
  );
  if (!exists) throw new HttpError(404, "Quest not found.");
  throw new HttpError(409, "That quest is busy. Try again.");
}

async function releaseTaskToggleLock(taskId, userId, token) {
  await tasks().updateOne(
    { _id: taskId, userId, toggleLock: token },
    { $unset: { toggleLock: "", toggleLockedAt: "" } }
  );
}

function validateTaskInput(body, { partial = false, existing = null } = {}) {
  const out = {};
  const has = (key) => body?.[key] !== undefined;

  if (!partial || has("title")) {
    const title = asText(body?.title);
    if (!title) throw new HttpError(400, "Give your quest a title.");
    out.title = title.slice(0, 140);
  }

  if (!partial || has("description")) {
    out.description = asText(body?.description).slice(0, 600);
  }

  if (!partial || has("taskType")) {
    if (!TASK_TYPES.includes(body?.taskType)) throw new HttpError(400, "Pick a quest type.");
    out.taskType = body.taskType;
  }

  if (!partial || has("frequency")) {
    if (!FREQUENCIES.includes(body?.frequency)) throw new HttpError(400, "Pick a frequency.");
    out.frequency = body.frequency;
  }

  if (!partial || has("dueDate")) {
    const value = body?.dueDate;
    out.dueDate = value ? String(value) : null;
  }

  if (!partial || has("xpReward") || has("frequency")) {
    const frequency = out.frequency ?? existing?.frequency ?? body?.frequency ?? "daily";
    const defaultValue = DEFAULT_XP[frequency] ?? 10;
    const ceiling = Math.max(defaultValue, defaultValue * MAX_REWARD_MULTIPLE);
    const requested = has("xpReward") ? Number(body?.xpReward) : existing?.xpReward ?? defaultValue;
    const xp = Number.isFinite(requested) ? Math.min(Math.max(requested, 1), ceiling) : defaultValue;
    out.xpReward = clampXpReward(frequency, xp);
  }

  if (!partial || has("eventId")) {
    out.eventId = body?.eventId ? String(body.eventId) : null;
  }

  return out;
}

tasksRouter.post("/", route(async (req, res) => {
  const input = validateTaskInput(req.body);
  const userId = req.userDoc._id;

  const requestedId = asText(req.body?.id);
  const undoToken = asText(req.body?.undoToken);

  if (requestedId) {
    const deleted = await tasks().findOne({ _id: requestedId, userId, undo: { $exists: true } });
    if (!deleted || !undoTokenMatches(userId, requestedId, undoToken, deleted.undo?.hash)) {
      throw new HttpError(403, "That undo is no longer valid.");
    }

    const restored = await undoTaskDeletion({
      userId,
      deleted,
      today: userToday(requestTimeZone(req)),
    });
    res.status(201).json(restored);
    return;
  }

  const activeCount = await tasks().countDocuments({
    userId,
    undo: { $exists: false },
    completedDates: { $not: { $elemMatch: { $ne: null } } },
  });
  if (activeCount >= MAX_ACTIVE_QUESTS) {
    throw new HttpError(
      409,
      `You already have ${MAX_ACTIVE_QUESTS} open quests. Finish or remove one to add another.`
    );
  }

  const task = {
    _id: uid(),
    userId,
    ...input,
    completedDates: [],
    xpAwards: {},
    createdAt: new Date().toISOString(),
  };

  await tasks().insertOne(task);
  res.status(201).json({ task: toTask(task) });
}));

tasksRouter.patch("/:id", route(async (req, res) => {
  const task = await tasks().findOne({ _id: req.params.id, userId: req.userDoc._id });
  if (!task) throw new HttpError(404, "Quest not found.");

  const input = validateTaskInput(req.body, { partial: true, existing: task });
  if (!Object.keys(input).length) throw new HttpError(400, "Nothing to update.");

  const updated = await tasks().findOneAndUpdate(
    { _id: task._id, userId: req.userDoc._id },
    { $set: input },
    { returnDocument: "after" }
  );
  res.json({ task: toTask(updated) });
}));

tasksRouter.delete("/:id", route(async (req, res) => {
  const task = await tasks().findOne({ _id: req.params.id, userId: req.userDoc._id });
  if (!task) throw new HttpError(404, "Quest not found.");

  const undo = createUndoToken(req.userDoc._id, task._id);
  const held = await tasks().findOneAndUpdate(
    { _id: task._id, userId: req.userDoc._id },
    {
      $set: {
        completedDatesBefore: task.completedDates ?? [],
        xpAwardsBefore: task.xpAwards ?? {},
        undo: { hash: undo.hash, at: new Date() },
      },
    },
    { returnDocument: "after" }
  );
  if (!held) throw new HttpError(404, "Quest not found.");

  res.json({ task: toTask(held), undoToken: undo.token });
}));

tasksRouter.post("/:id/toggle", route(async (req, res) => {
  const userId = req.userDoc._id;
  const zone = requestTimeZone(req);

  const offset = zoneOffsetMinutes(zone);
  const sessionState = nextSessionState(req.sessionDoc ?? {}, offset);
  if (dayJumpedBy(req.sessionDoc, offset) && req.sessionDoc.resets >= MAX_DAY_RESETS) {
    throw new HttpError(
      409,
      "Your device's time zone keeps changing, so today's progress is paused. Set the correct time zone, then try again tomorrow."
    );
  }

  const lock = await acquireTaskToggleLock(req.params.id, userId);
  try {
    const task = lock.task;
    const eventDocs = await events().find({ userId }).toArray();
    const attempts = Boolean(task.completedDates?.length) ? 6 : 24;
    let taskDoc = task;
    let conflict = false;

    for (let attempt = 0; attempt < attempts; attempt++) {
      const userDoc = await users().findOne({ _id: userId });
      if (!userDoc) throw new HttpError(401, "Your session expired. Sign in again.");
      const taskDocs = await tasks().find({ userId }).toArray();
      const current = taskDocs.find((doc) => doc._id === taskDoc._id) ?? taskDoc;

      const result = toggleTask({
        user: userDoc,
        tasks: taskDocs,
        events: eventDocs,
        task: current,
        today: userToday(zone),
      });

      const claim = await users().findOneAndUpdate(
        {
          _id: userId,
          totalXP: userDoc.totalXP ?? 0,
          xpToday: userDoc.xpToday ?? null,
          completedCount: userDoc.completedCount,
        },
        {
          $set: {
            totalXP: result.user.totalXP,
            unlockedBadges: result.user.unlockedBadges,
            journey: result.user.journey,
            xpToday: result.user.xpToday,
            collectibles: result.user.collectibles,
            collectibleAwards: result.user.collectibleAwards,
            collectibleHistory: result.user.collectibleHistory,
            completedCount: result.task.completedDates.length,
          },
        },
        { returnDocument: "after" }
      );

      if (!claim) {
        conflict = true;
        continue;
      }

      await tasks().updateOne(
        { _id: current._id, userId, completedDates: current.completedDates ?? [] },
        { $set: { completedDates: result.task.completedDates, xpAwards: result.task.xpAwards } }
      );

      if (Object.keys(sessionState).length) {
        await sessions()
          .updateOne({ token: req.authToken }, { $set: sessionState })
          .catch(() => {});
      }

      res.json({
        task: toTask(result.task),
        user: toUser(withToday(req, claim)),
        newBadges: result.newBadges,
        lastAward: result.lastAward,
        reopened: result.reopened,
        activityAfter: result.activityAfter,
        activityToday: userToday(zone),
      });
      return;
    }

    if (conflict) throw new HttpError(409, "That quest is busy. Try again.");
    throw new HttpError(500, "Something went wrong. Try again.");
  } finally {
    await releaseTaskToggleLock(req.params.id, userId, lock.token).catch(() => {});
  }
}));
