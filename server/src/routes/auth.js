import { Router } from "express";

import { withToday } from "../calendar.js";
import { events, sessions, tasks, users } from "../db.js";
import { toEvent, toTask, toUser } from "../domain.js";
import { HttpError, asText, isEmail, route } from "../http.js";
import { DEFAULT_PREFERENCES, starterTasks } from "../seed.js";
import { demoFromTemplate, pruneDemoAccounts, removeLegacySharedDemo } from "../demo.js";
import { rateLimit } from "../rate-limit.js";
import { hashPassword, verifyPassword } from "../security.js";
import { clearSession, createSession, destroySession, requireAuth } from "../session.js";
import { createJourney } from "../../../client/src/lib/journey.js";
import { uid } from "../../../client/src/lib/id.js";

export const authRouter = Router();

// Sign-in guessing and bulk sign-ups share a budget per IP. The real login
// check stays where it is; this only stops the request before it costs a
// password hash or a database write.
const loginLimit = rateLimit({
  name: "login",
  max: 20,
  message: "Too many sign-in attempts. Wait a few minutes and try again.",
});
const registerLimit = rateLimit({
  name: "register",
  max: 10,
  windowMs: 60 * 60 * 1000,
  message: "Too many accounts created from here. Try again later.",
});
const demoLimit = rateLimit({
  name: "demo",
  max: 30,
  message: "Too many demo sessions. Try again later.",
});

// The session cookie is the only credential the client ever sees; the payload
// carries just the data the screens need.
async function payloadFor(req, userId) {
  const [user, taskDocs, eventDocs] = await Promise.all([
    users().findOne({ _id: userId }),
    tasks().find({ userId }).sort({ createdAt: 1 }).toArray(),
    events().find({ userId }).sort({ createdAt: 1 }).toArray(),
  ]);
  return {
    user: toUser(withToday(req, user)),
    tasks: taskDocs.map(toTask),
    events: eventDocs.map(toEvent),
  };
}

authRouter.post("/register", registerLimit, route(async (req, res) => {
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
  await createSession(req, res, user._id);
  res.status(201).json(await payloadFor(req, user._id));
}));

authRouter.post("/login", loginLimit, route(async (req, res) => {
  const email = asText(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const user = await users().findOne({ email });

  // Demo copies carry no password hash, so they can never be signed into.
  if (!user?.passwordHash || !verifyPassword(password, user.passwordHash)) {
    throw new HttpError(401, "Incorrect email or password.");
  }

  await createSession(req, res, user._id);
  res.json(await payloadFor(req, user._id));
}));

// Every visitor gets a private, disposable copy of the demo built from an
// in-memory template, so nobody sees another person's edits or photo uploads.
authRouter.post("/demo", demoLimit, route(async (req, res) => {
  await Promise.all([removeLegacySharedDemo(), pruneDemoAccounts()]);

  const seeded = demoFromTemplate();
  await users().insertOne(seeded.user);
  await tasks().insertMany(seeded.tasks);
  await events().insertMany(seeded.events);

  await createSession(req, res, seeded.user._id);
  res.json(await payloadFor(req, seeded.user._id));
}));

authRouter.post("/logout", requireAuth, route(async (req, res) => {
  await destroySession(req.authToken);
  clearSession(req, res);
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

export { DEMO_EMAIL, DEMO_PASSWORD } from "../seed.js";
