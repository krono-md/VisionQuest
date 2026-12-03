import { Router } from "express";

import { withToday } from "../calendar.js";
import { events, tasks, users } from "../db.js";
import { syncBadges, toEvent, toUser } from "../domain.js";
import { HttpError, asText, route } from "../http.js";
import {
  isSafeSegment,
  photoFileExists,
  photoUrls,
  removePhotoFiles,
  saveEventPhoto,
} from "../photos.js";
import { requireAuth } from "../session.js";
import { uid } from "../../../client/src/lib/id.js";
import { EVENT_TYPES } from "../../../client/src/lib/gamification.js";

export const eventsRouter = Router();

eventsRouter.use(requireAuth);

const MAX_PHOTOS = 80;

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

function validateDimensions(body) {
  const width = Math.round(Number(body?.width));
  const height = Math.round(Number(body?.height));
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
    throw new HttpError(400, "That photo has no usable size.");
  }
  if (width > 20000 || height > 20000) throw new HttpError(400, "That photo is too large.");
  return { width, height };
}

async function restoredPhotos(raw, userId, eventId) {
  if (!Array.isArray(raw)) return [];
  const photos = [];
  const seen = new Set();

  for (const item of raw.slice(0, MAX_PHOTOS)) {
    const id = asText(item?.id);
    const width = Math.round(Number(item?.width));
    const height = Math.round(Number(item?.height));
    if (!isSafeSegment(id) || seen.has(id)) continue;
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) continue;

    if (!(await photoFileExists(userId, eventId, id))) continue;

    const urls = photoUrls(userId, eventId, id);
    photos.push({
      id,
      src: urls.src,
      thumbSrc: urls.thumbSrc,
      width,
      height,
      createdAt: asText(item?.createdAt) || new Date().toISOString(),
    });
    seen.add(id);
  }

  return photos;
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
  res.status(status).json({ event: toEvent(event), user: toUser(withToday(req, user)), newBadges: fresh });
}

eventsRouter.post("/", route(async (req, res) => {
  const eventId = asText(req.body?.id) || uid();
  if (!isSafeSegment(eventId)) throw new HttpError(400, "Invalid event.");

  const input = validateEventInput(req.body);
  const photos = await restoredPhotos(req.body?.photos, req.userDoc._id, eventId);
  const requestedCover = asText(req.body?.coverPhotoId);
  const coverPhotoId = photos.some((photo) => photo.id === requestedCover)
    ? requestedCover
    : photos[0]?.id ?? null;

  const event = {
    _id: eventId,
    userId: req.userDoc._id,
    ...input,
    photos,
    coverPhotoId,
    createdAt: req.body?.createdAt ? String(req.body.createdAt) : new Date().toISOString(),
  };
  await events().insertOne(event);
  await respondWithUser(req, res, event, 201);
}));

eventsRouter.post("/:id/photos", route(async (req, res) => {
  const event = await events().findOne({ _id: req.params.id, userId: req.userDoc._id });
  if (!event) throw new HttpError(404, "Event not found.");
  if ((event.photos ?? []).length >= MAX_PHOTOS) {
    throw new HttpError(409, "This album is full.");
  }

  const { width, height } = validateDimensions(req.body);
  const photoId = uid();
  const urls = await saveEventPhoto({
    userId: req.userDoc._id,
    eventId: event._id,
    photoId,
    photo: req.body?.photo,
    thumb: req.body?.thumb,
  });

  const photo = {
    id: photoId,
    ...urls,
    width,
    height,
    createdAt: new Date().toISOString(),
  };

  const patch = {
    $push: { photos: photo },
    $set: { updatedAt: new Date().toISOString() },
  };
  if (!event.coverPhotoId) patch.$set.coverPhotoId = photoId;

  const updated = await events().findOneAndUpdate(
    { _id: event._id, userId: req.userDoc._id },
    patch,
    { returnDocument: "after" }
  );

  if (!updated) {
    await removePhotoFiles(req.userDoc._id, event._id, photoId);
    throw new HttpError(404, "Event not found.");
  }

  await respondWithUser(req, res, updated, 201);
}));

eventsRouter.patch("/:id/photos/:photoId/cover", route(async (req, res) => {
  const event = await events().findOne({ _id: req.params.id, userId: req.userDoc._id });
  if (!event) throw new HttpError(404, "Event not found.");
  if (!(event.photos ?? []).some((photo) => photo.id === req.params.photoId)) {
    throw new HttpError(404, "Photo not found.");
  }

  const updated = await events().findOneAndUpdate(
    { _id: event._id, userId: req.userDoc._id },
    { $set: { coverPhotoId: req.params.photoId } },
    { returnDocument: "after" }
  );
  if (!updated) throw new HttpError(404, "Event not found.");
  await respondWithUser(req, res, updated);
}));

eventsRouter.delete("/:id/photos/:photoId", route(async (req, res) => {
  const event = await events().findOne({ _id: req.params.id, userId: req.userDoc._id });
  if (!event) throw new HttpError(404, "Event not found.");
  if (!(event.photos ?? []).some((photo) => photo.id === req.params.photoId)) {
    throw new HttpError(404, "Photo not found.");
  }

  const photos = (event.photos ?? []).filter((photo) => photo.id !== req.params.photoId);
  const coverPhotoId = event.coverPhotoId === req.params.photoId
    ? photos[0]?.id ?? null
    : event.coverPhotoId ?? photos[0]?.id ?? null;

  const updated = await events().findOneAndUpdate(
    { _id: event._id, userId: req.userDoc._id },
    { $set: { photos, coverPhotoId } },
    { returnDocument: "after" }
  );
  if (!updated) throw new HttpError(404, "Event not found.");
  await removePhotoFiles(req.userDoc._id, event._id, req.params.photoId);
  await respondWithUser(req, res, updated);
}));

eventsRouter.post("/:id/items/:itemId/toggle", route(async (req, res) => {
  const eventId = asText(req.params.id);
  const itemId = asText(req.params.itemId);
  if (!eventId || !itemId) throw new HttpError(404, "Checklist item not found.");

  for (let attempt = 0; attempt < 24; attempt++) {
    const event = await events().findOne({ _id: eventId, userId: req.userDoc._id });
    if (!event) throw new HttpError(404, "Event not found.");

    const item = (event.items ?? []).find((entry) => entry.id === itemId);
    if (!item) throw new HttpError(404, "Checklist item not found.");

    const done = Boolean(item.done);
    const updated = await events().findOneAndUpdate(
      {
        _id: event._id,
        userId: req.userDoc._id,
        items: { $elemMatch: done ? { id: itemId, done: true } : { id: itemId, done: { $ne: true } } },
      },
      { $set: { "items.$.done": !done } },
      { returnDocument: "after" }
    );

    if (!updated) continue;
    await respondWithUser(req, res, updated);
    return;
  }

  throw new HttpError(409, "That checklist is busy. Try again.");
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
