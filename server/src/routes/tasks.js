import { Router } from "express";

import { requestTimeZone, userToday, withToday } from "../calendar.js";
import { events, tasks, users } from "../db.js";
import { toTask, toUser, toggleTask } from "../domain.js";
import { HttpError, asText, route } from "../http.js";
import { requireAuth } from "../session.js";
import { DEFAULT_XP, FREQUENCIES, TASK_TYPES, clampXpReward } from "../../../client/src/lib/gamification.js";
import { uid } from "../../../client/src/lib/id.js";

export const tasksRouter = Router();

tasksRouter.use(requireAuth);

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
    const fallback = DEFAULT_XP[frequency] ?? 10;
    const xp = has("xpReward") ? body?.xpReward : existing?.xpReward ?? fallback;
    out.xpReward = clampXpReward(frequency, xp);
  }

  if (!partial || has("eventId")) {
    out.eventId = body?.eventId ? String(body.eventId) : null;
  }

  return out;
}

function sanitizeXpAwards(raw, completedDates) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const dates = new Set(completedDates);

  return Object.fromEntries(
    Object.entries(raw)
      .filter(([date, value]) => dates.has(date) && Number.isFinite(Number(value)) && Number(value) >= 0)
      .map(([date, value]) => [date, Math.min(Math.round(Number(value)), 500)])
  );
}

tasksRouter.post("/", route(async (req, res) => {
  const input = validateTaskInput(req.body);
  const requestedId = asText(req.body?.id);
  const completedDates = Array.isArray(req.body?.completedDates)
    ? [...new Set(req.body.completedDates.filter((date) => typeof date === "string"))]
    : [];
  const task = {
    _id: requestedId || uid(),
    userId: req.userDoc._id,
    ...input,
    completedDates,
    xpAwards: sanitizeXpAwards(req.body?.xpAwards, completedDates),
    createdAt: req.body?.createdAt ? String(req.body.createdAt) : new Date().toISOString(),
  };

  const existing = await tasks().findOne({ _id: task._id });
  if (existing) {
    if (existing.userId !== req.userDoc._id) throw new HttpError(409, "That quest id is already taken.");
    res.json({ task: toTask(existing) });
    return;
  }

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
  const task = await tasks().findOneAndDelete({ _id: req.params.id, userId: req.userDoc._id });
  if (!task) throw new HttpError(404, "Quest not found.");
  res.json({ task: toTask(task) });
}));

tasksRouter.post("/:id/toggle", route(async (req, res) => {
  const userId = req.userDoc._id;
  const zone = requestTimeZone(req);
  const [task, eventDocs] = await Promise.all([
    tasks().findOne({ _id: req.params.id, userId }),
    events().find({ userId }).toArray(),
  ]);
  if (!task) throw new HttpError(404, "Quest not found.");

  const attempts = Boolean(task.completedDates?.length) ? 6 : 24;
  let taskDoc = task;
  let conflict = false;

  for (let attempt = 0; attempt < attempts; attempt++) {
    // Re-read the user on every pass: another toggle may have moved XP.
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

    // Compare-and-set on the previous state so concurrent toggles retry instead
    // of overwriting each other's XP, journey, badges, and drops.
    const claim = await users().findOneAndUpdate(
      { _id: userId, totalXP: userDoc.totalXP ?? 0, xpToday: userDoc.xpToday ?? null },
      {
        $set: {
          totalXP: result.user.totalXP,
          unlockedBadges: result.user.unlockedBadges,
          journey: result.user.journey,
          xpToday: result.user.xpToday,
          collectibles: result.user.collectibles,
          collectibleAwards: result.user.collectibleAwards,
          collectibleHistory: result.user.collectibleHistory,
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
}));
