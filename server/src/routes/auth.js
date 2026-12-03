import { Router } from "express";

import { withToday } from "../calendar.js";
import { events, sessions, tasks, users } from "../db.js";
import { toEvent, toTask, toUser } from "../domain.js";
import { HttpError, asText, isEmail, route } from "../http.js";
import {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  DEMO_VERSION,
  DEFAULT_PREFERENCES,
  demoSeed,
  starterTasks,
} from "../seed.js";
import { removeUserUploads } from "../photos.js";
import { hashPassword, verifyPassword } from "../security.js";
import { createSession, destroySession, requireAuth } from "../session.js";
import { createJourney } from "../../../client/src/lib/journey.js";
import { uid } from "../../../client/src/lib/id.js";

export const authRouter = Router();

async function payloadFor(req, userId, token) {
  const [user, taskDocs, eventDocs] = await Promise.all([
    users().findOne({ _id: userId }),
    tasks().find({ userId }).sort({ createdAt: 1 }).toArray(),
    events().find({ userId }).sort({ createdAt: 1 }).toArray(),
  ]);
  return {
    token,
    user: toUser(withToday(req, user)),
    tasks: taskDocs.map(toTask),
    events: eventDocs.map(toEvent),
  };
}

authRouter.post("/register", route(async (req, res) => {
  const name = asText(req.body?.name);
  const email = asText(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!name) throw new HttpError(400, "Enter your name.");
  if (!isEmail(email)) throw new HttpError(400, "Enter a valid email address.");
  if (password.length < 6) throw new HttpError(400, "Use at least 6 characters for your password.");

  const existing = await users().findOne({ email });
  if (existing) throw new HttpError(409, "An account with that email already exists.");

  const user = {
    _id: uid(),
    name,
    email,
    passwordHash: hashPassword(password),
    totalXP: 0,
    unlockedBadges: [],
    preferences: { ...DEFAULT_PREFERENCES },
    journey: createJourney(),
    avatar: null,
    createdAt: new Date().toISOString(),
  };

  try {
    await users().insertOne(user);
  } catch (error) {
    if (error?.code === 11000) throw new HttpError(409, "An account with that email already exists.");
    throw error;
  }

  await tasks().insertMany(starterTasks(user._id));
  const token = await createSession(user._id);
  res.status(201).json(await payloadFor(req, user._id, token));
}));

authRouter.post("/login", route(async (req, res) => {
  const email = asText(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const user = await users().findOne({ email });

  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new HttpError(401, "Incorrect email or password.");
  }

  const token = await createSession(user._id);
  res.json(await payloadFor(req, user._id, token));
}));

authRouter.post("/demo", route(async (req, res) => {
  const existing = await users().findOne({ email: DEMO_EMAIL });

  if (existing && existing.demoVersion === DEMO_VERSION) {
    const token = await createSession(existing._id);
    res.json(await payloadFor(req, existing._id, token));
    return;
  }

  if (existing) {
    await Promise.all([
      tasks().deleteMany({ userId: existing._id }),
      events().deleteMany({ userId: existing._id }),
      sessions().deleteMany({ userId: existing._id }),
      users().deleteOne({ _id: existing._id }),
    ]);
    await removeUserUploads(existing._id);
  }

  const seeded = demoSeed();
  await users().insertOne(seeded.user);
  await tasks().insertMany(seeded.tasks);
  await events().insertMany(seeded.events);

  const token = await createSession(seeded.user._id);
  res.json(await payloadFor(req, seeded.user._id, token));
}));

authRouter.post("/logout", requireAuth, route(async (req, res) => {
  await destroySession(req.authToken);
  res.json({ ok: true });
}));

authRouter.get("/session", requireAuth, route(async (req, res) => {
  const [taskDocs, eventDocs] = await Promise.all([
    tasks().find({ userId: req.userDoc._id }).sort({ createdAt: 1 }).toArray(),
    events().find({ userId: req.userDoc._id }).sort({ createdAt: 1 }).toArray(),
  ]);
  res.json({
    user: toUser(withToday(req, req.userDoc)),
    tasks: taskDocs.map(toTask),
    events: eventDocs.map(toEvent),
  });
}));

export { DEMO_EMAIL, DEMO_PASSWORD };
