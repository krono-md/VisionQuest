import { Router } from "express";

import { events, tasks, users } from "../db.js";
import { syncBadges, toEvent, toUser } from "../domain.js";
import { HttpError, asText, route } from "../http.js";
import { requireAuth } from "../session.js";
import { uid } from "../../../client/src/lib/id.js";
import { EVENT_TYPES } from "../../../client/src/lib/gamification.js";

export const eventsRouter = Router();

eventsRouter.use(requireAuth);

function validateItems(items) {
  if (!Array.isArray(items)) throw new HttpError(400, "Event checklist must be a list.");
  if (items.length > 60) throw new HttpError(400, "That checklist is too long.");
  return items.map((item) => ({
    id: asText(item?.id) || uid(),
    text: asText(item?.text).slice(0, 200),
    done: Boolean(item?.done),
  })).filter((item) => item.text);
}

function validateEventInput(body, { partial = false } = {}) {
  const out = {};
  const has = (key) => body?.[key] !== undefined;

  if (!partial || has("title")) {
    const title = asText(body?.title);
    if (!title) throw new HttpError(400, "Give your event a title.");
    out.title = title.slice(0, 140);
  }

  if (!partial || has("eventType")) {
    if (!EVENT_TYPES.includes(body?.eventType)) throw new HttpError(400, "Pick an event type.");
    out.eventType = body.eventType;
  }

  if (!partial || has("description")) out.description = asText(body?.description).slice(0, 600);
  if (!partial || has("startDate")) out.startDate = body?.startDate ? String(body.startDate) : null;
  if (!partial || has("endDate")) out.endDate = body?.endDate ? String(body.endDate) : null;
  if (!partial || has("items")) out.items = validateItems(body?.items ?? []);

  return out;
}

async function respondWithUser(req, res, event, status = 200) {
  const [taskDocs, eventDocs] = await Promise.all([
    tasks().find({ userId: req.userDoc._id }).toArray(),
    events().find({ userId: req.userDoc._id }).toArray(),
  ]);
  const { user, fresh } = syncBadges(req.userDoc, taskDocs, eventDocs);
  if (fresh.length) {
    await users().updateOne({ _id: user._id }, { $set: { unlockedBadges: user.unlockedBadges } });
  }
  res.status(status).json({ event: toEvent(event), user: toUser(user), newBadges: fresh });
}

eventsRouter.post("/", route(async (req, res) => {
  const input = validateEventInput(req.body);
  const event = {
    _id: asText(req.body?.id) || uid(),
    userId: req.userDoc._id,
    ...input,
    createdAt: req.body?.createdAt ? String(req.body.createdAt) : new Date().toISOString(),
  };
  await events().insertOne(event);
  await respondWithUser(req, res, event, 201);
}));

eventsRouter.patch("/:id", route(async (req, res) => {
  const event = await events().findOne({ _id: req.params.id, userId: req.userDoc._id });
  if (!event) throw new HttpError(404, "Event not found.");

  const input = validateEventInput(req.body, { partial: true });
  if (!Object.keys(input).length) throw new HttpError(400, "Nothing to update.");

  const updated = await events().findOneAndUpdate(
    { _id: event._id, userId: req.userDoc._id },
    { $set: input },
    { returnDocument: "after" }
  );
  await respondWithUser(req, res, updated);
}));

eventsRouter.delete("/:id", route(async (req, res) => {
  const event = await events().findOneAndDelete({ _id: req.params.id, userId: req.userDoc._id });
  if (!event) throw new HttpError(404, "Event not found.");
  await respondWithUser(req, res, event);
}));
