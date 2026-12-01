import { Router } from "express";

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

// Preserve the exact XP each date was worth so editing a reward later cannot
// change the amount subtracted when a quest is reopened.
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
  const task = await tasks().findOne({ _id: req.params.id, userId: req.userDoc._id });
  if (!task) throw new HttpError(404, "Quest not found.");

  const [taskDocs, eventDocs] = await Promise.all([
    tasks().find({ userId: req.userDoc._id }).toArray(),
    events().find({ userId: req.userDoc._id }).toArray(),
  ]);

  const result = toggleTask({
    user: req.userDoc,
    tasks: taskDocs,
    events: eventDocs,
    task,
  });

  await Promise.all([
    tasks().updateOne(
      { _id: result.task._id },
      { $set: { completedDates: result.task.completedDates, xpAwards: result.task.xpAwards } }
    ),
    users().updateOne(
      { _id: req.userDoc._id },
      {
        $set: {
          totalXP: result.user.totalXP,
          unlockedBadges: result.user.unlockedBadges,
          journey: result.user.journey,
          xpToday: result.user.xpToday,
        },
      }
    ),
  ]);

  res.json({
    task: toTask(result.task),
    user: toUser({
      ...req.userDoc,
      totalXP: result.user.totalXP,
      unlockedBadges: result.user.unlockedBadges,
      journey: result.user.journey,
    }),
    newBadges: result.newBadges,
    lastAward: result.lastAward,
    reopened: result.reopened,
    activityAfter: result.activityAfter,
  });
}));
