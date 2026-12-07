import { Router } from "express";

import { withToday } from "../calendar.js";
import { events, passwordResets, sessions, tasks, users } from "../db.js";
import { toUser } from "../domain.js";
import { HttpError, asText, isEmail, route } from "../http.js";
import { removeUserUploads } from "../photos.js";
import { verifyPassword } from "../security.js";
import { clearSession, destroyOtherSessions, requireAuth } from "../session.js";
import { DEFAULT_PREFERENCES } from "../seed.js";
import {
  journeyOf,
  syncUnlockedCharacters,
  unlockedCharacterIdsFor,
} from "../../../client/src/lib/journey.js";

export const meRouter = Router();

meRouter.use(requireAuth);

meRouter.patch("/", route(async (req, res) => {
  const patch = {};

  if (req.body?.name !== undefined) {
    const name = asText(req.body.name);
    if (!name) throw new HttpError(400, "Enter your name.");
    patch.name = name;
  }

  if (req.body?.email !== undefined) {
    const email = asText(req.body.email).toLowerCase();
    if (!isEmail(email)) throw new HttpError(400, "Enter a valid email address.");
    if (email === req.userDoc.email) throw new HttpError(409, "That is already your email address.");
    const clash = await users().findOne({ email, _id: { $ne: req.userDoc._id } });
    if (clash) throw new HttpError(409, "An account with that email already exists.");
    patch.email = email;
  }

  if (!Object.keys(patch).length) throw new HttpError(400, "Nothing to update.");

  const updated = await users().findOneAndUpdate(
    { _id: req.userDoc._id },
    { $set: patch },
    { returnDocument: "after" }
  );
  if (patch.email) await destroyOtherSessions(req.userDoc._id, req.authToken);
  res.json({ user: toUser(withToday(req, updated)) });
}));

meRouter.patch("/preferences", route(async (req, res) => {
  const patch = {};
  for (const key of Object.keys(DEFAULT_PREFERENCES)) {
    if (typeof req.body?.[key] === "boolean") patch[`preferences.${key}`] = req.body[key];
  }
  if (!Object.keys(patch).length) throw new HttpError(400, "No preference changes supplied.");

  const updated = await users().findOneAndUpdate(
    { _id: req.userDoc._id },
    { $set: patch },
    { returnDocument: "after" }
  );
  res.json({ user: toUser(withToday(req, updated)) });
}));

meRouter.patch("/avatar", route(async (req, res) => {
  const avatar = req.body?.avatar ?? null;
  if (avatar !== null && (typeof avatar !== "string" || avatar.length > 3_000_000)) {
    throw new HttpError(400, "That avatar image is too large.");
  }

  const updated = await users().findOneAndUpdate(
    { _id: req.userDoc._id },
    { $set: { avatar } },
    { returnDocument: "after" }
  );
  res.json({ user: toUser(withToday(req, updated)) });
}));

  meRouter.patch("/journey", route(async (req, res) => {
    const characterId = asText(req.body?.characterId);
    const userTasks = await tasks().find({ userId: req.userDoc._id }).toArray();
    const unlocked = unlockedCharacterIdsFor(withToday(req, req.userDoc), userTasks);
    if (!characterId || !unlocked.includes(characterId)) {
      throw new HttpError(409, "That runner is still locked.");
    }

    const journey = syncUnlockedCharacters(
      { ...req.userDoc, journey: { ...journeyOf(req.userDoc), characterId } },
      userTasks
    ).journey;
    const updated = await users().findOneAndUpdate(
      { _id: req.userDoc._id },
      { $set: { journey } },
      { returnDocument: "after" }
    );
    res.json({ user: toUser(withToday(req, updated)) });
  }));

meRouter.delete("/", route(async (req, res) => {
  const userId = req.userDoc._id;
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (req.userDoc.passwordHash && !verifyPassword(password, req.userDoc.passwordHash)) {
    throw new HttpError(403, "Enter your password to delete your account.");
  }

  await Promise.all([
    tasks().deleteMany({ userId }),
    events().deleteMany({ userId }),
    sessions().deleteMany({ userId }),
    passwordResets().deleteMany({ userId }),
  ]);
  await users().deleteOne({ _id: userId });
  await removeUserUploads(userId, userId);
  clearSession(req, res);
  res.json({ ok: true });
}));
