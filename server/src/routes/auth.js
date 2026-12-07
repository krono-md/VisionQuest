import { Router } from "express";

import { withToday } from "../calendar.js";
import { events, passwordResets, sessions, tasks, users } from "../db.js";
import { toEvent, toTask, toUser } from "../domain.js";
import { HttpError, asText, isEmail, route } from "../http.js";
import { DEFAULT_PREFERENCES, DEMO_EMAIL, starterTasks } from "../seed.js";
import { demoFromTemplate, pruneDemoAccounts, removeLegacySharedDemo } from "../demo.js";
import { rateLimit } from "../rate-limit.js";
import { hashPassword, verifyPassword } from "../security.js";
import { PASSWORD_RESET_TTL_MS, mailConfigured, newResetToken, resetLink, sendResetEmail } from "../mail.js";
import { clearSession, createSession, destroySession, requireAuth } from "../session.js";
import { hashToken } from "../tokens.js";
import { createJourney } from "../../../client/src/lib/journey.js";
import { uid } from "../../../client/src/lib/id.js";

export const authRouter = Router();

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
const resetLimit = rateLimit({
  name: "password-reset",
  max: 5,
  windowMs: 60 * 60 * 1000,
  message: "Too many reset requests. Try again in an hour.",
});
const demoLimit = rateLimit({
  name: "demo",
  max: 30,
  message: "Too many demo sessions. Try again later.",
});

function withResetCount(user) {
  return user?.resetCount ? { resetCount: user.resetCount } : {};
}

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
  if (email === DEMO_EMAIL) {
    throw new HttpError(409, "That email is reserved for demo sessions. Use another address.");
  }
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
  await createSession(req, res, user._id, withResetCount(user));
  res.status(201).json(await payloadFor(req, user._id));
}));

authRouter.post("/login", loginLimit, route(async (req, res) => {
  const email = asText(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const user = await users().findOne({ email });

  if (!user?.passwordHash || !verifyPassword(password, user.passwordHash)) {
    throw new HttpError(401, "Incorrect email or password.");
  }

  await createSession(req, res, user._id, withResetCount(user));
  res.json(await payloadFor(req, user._id));
}));

authRouter.post("/password/forgot", resetLimit, route(async (req, res) => {
  const email = asText(req.body?.email).toLowerCase();
  const reply = {
    ok: true,
    mailConfigured: mailConfigured(),
    message: "If that email has an account, a reset link is on its way.",
  };

  const user = isEmail(email) ? await users().findOne({ email, passwordHash: { $exists: true } }) : null;
  if (!user?.passwordHash) {
    res.json(reply);
    return;
  }

  const token = newResetToken();
  const now = new Date();
  await passwordResets().deleteMany({ userId: user._id });
  await passwordResets().insertOne({
    _id: hashToken(token),
    userId: user._id,
    email: user.email,
    createdAt: now,
    expiresAt: new Date(now.getTime() + PASSWORD_RESET_TTL_MS),
  });

  res.json(reply);

  const link = resetLink(token);
  sendResetEmail(user.email, link)
    .then((sent) => {
      if (!sent && process.env.NODE_ENV !== "production") {
        console.info(`Password reset link for ${user.email}: ${link}`);
      }
    })
    .catch(async (error) => {
      console.error("Could not send the reset email:", error.message);
      await passwordResets().deleteOne({ _id: hashToken(token) }).catch(() => {});
    });
}));

authRouter.post("/password/reset", resetLimit, route(async (req, res) => {
  const token = asText(req.body?.token);
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!token) throw new HttpError(400, "That reset link is incomplete.");
  if (password.length < 6) throw new HttpError(400, "Use at least 6 characters for your password.");

  // Consume the token before changing the password so concurrent submissions
  // cannot both pass validation and reset the account.
  const pending = await passwordResets().findOneAndDelete({ _id: hashToken(token) });
  if (!pending) throw new HttpError(400, "That reset link has expired. Request a new one.");
  if (pending.expiresAt && pending.expiresAt.getTime() <= Date.now()) {
    throw new HttpError(400, "That reset link has expired. Request a new one.");
  }

  const user = await users().findOne({ _id: pending.userId });
  if (!user) throw new HttpError(400, "That reset link has expired. Request a new one.");

  await passwordResets().deleteMany({ userId: user._id });
  await users().updateOne(
    { _id: user._id },
    {
      $set: {
        passwordHash: hashPassword(password),
        passwordChangedAt: new Date(),
        resetCount: 0,
        resetAt: null,
      },
    }
  );
  await sessions().deleteMany({ userId: user._id });

  res.json({ ok: true, email: user.email });
}));

authRouter.post("/demo", demoLimit, route(async (req, res) => {
  await Promise.all([removeLegacySharedDemo(), pruneDemoAccounts()]);

  const seeded = demoFromTemplate();
  await users().insertOne(seeded.user);
  await tasks().insertMany(seeded.tasks);
  await events().insertMany(seeded.events);

  await createSession(req, res, seeded.user._id, withResetCount(seeded.user));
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
