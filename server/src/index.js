import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import express from "express";

import { PORT } from "./config.js";
import { closeDatabase, connectDatabase } from "./db.js";
import { HttpError } from "./http.js";
import { pruneDemoAccounts } from "./demo.js";
import { CSRF_COOKIE, cookieOptions } from "./session.js";
import { authRouter } from "./routes/auth.js";
import { eventsRouter } from "./routes/events.js";
import { meRouter } from "./routes/me.js";
import {
  PHOTO_STORAGE,
  UPLOAD_DIR,
  ensureUploadDir,
  isSafeSegment,
  pruneOrphanUploads,
  readPhoto,
} from "./photos.js";
import { tasksRouter } from "./routes/tasks.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(here, "../../client/dist");

const app = express();
app.disable("x-powered-by");
// Render sits behind a proxy; trusting the first hop reports the real client IP.
app.set("trust proxy", 1);
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(UPLOAD_DIR, {
  index: false,
  dotfiles: "deny",
  maxAge: "365d",
  immutable: true,
}));
app.use("/uploads", (req, res) => {
  res.status(404).json({ error: "Not found." });
});

// Photos live in Mongo by default, so they outlast a redeploy. The path
// carries the owner and event ids, which is what scopes the lookup.
// Photo ids are random UUIDs, and a file only resolves when its owner, event,
// and id all line up, so a guessed URL cannot reach someone else's album.
app.get("/api/photos/:userId/:eventId/:file", async (req, res, next) => {
  try {
    const { userId, eventId } = req.params;
    const file = req.params.file ?? "";
    const isThumb = file.endsWith("-thumb");
    const photoId = isThumb ? file.slice(0, -"-thumb".length) : file;
    if (!isSafeSegment(userId) || !isSafeSegment(eventId) || !isSafeSegment(photoId)) {
      res.status(404).json({ error: "Not found." });
      return;
    }

    const data = await readPhoto(userId, eventId, photoId, isThumb ? "thumb" : "full");
    if (!data) {
      res.status(404).json({ error: "Not found." });
      return;
    }

    res.set({
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    });
    res.send(data);
  } catch (error) {
    next(error);
  }
});

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    service: "visionquest",
    photoStorage: PHOTO_STORAGE,
    time: new Date().toISOString(),
  });
});

app.use("/api/auth", authRouter);
app.use("/api/me", meRouter);
app.use("/api/tasks", tasksRouter);
app.use("/api/events", eventsRouter);

app.use("/api", (req, res) => {
  res.status(404).json({ error: "Not found." });
});

if (fs.existsSync(path.join(clientDist, "index.html"))) {
  app.use(express.static(clientDist));
  app.get("*", (req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  // A rejected sign-in must not leave the CSRF cookie behind, or the client
  // would think a session exists and skip its own sign-in screen.
  if (error?.status === 401 && req.path === "/login") {
    const { maxAge, ...rest } = cookieOptions(req);
    res.clearCookie(CSRF_COOKIE, { ...rest, httpOnly: false });
  }
  const status =
    error instanceof HttpError
      ? error.status
      : Number.isInteger(error?.status) && error.status >= 400 && error.status < 500
        ? error.status
        : 500;
  if (status >= 500) console.error(error);
  const message =
    status === 413
      ? "That upload is too large."
      : status >= 500
        ? "Something went wrong. Try again."
        : error.message;
  res.status(status).json({ error: message });
});

async function main() {
  await connectDatabase();
  await ensureUploadDir();
  pruneOrphanUploads().catch(() => {});
  pruneDemoAccounts().catch(() => {});
  console.log("Connected to MongoDB.");
  console.log(`Photo storage: ${PHOTO_STORAGE}.`);
  if (PHOTO_STORAGE === "local") {
    console.warn(
      "PHOTO_STORAGE=local writes photos to disk. Hosts with ephemeral disks (Render, Fly) erase them on redeploy — unset PHOTO_STORAGE to keep them in MongoDB."
    );
  }
  app.listen(PORT, () => {
    console.log(`VisionQuest API listening on http://127.0.0.1:${PORT}`);
  });
  setInterval(() => pruneOrphanUploads().catch(() => {}), 6 * 60 * 60 * 1000).unref();
  setInterval(() => pruneDemoAccounts().catch(() => {}), 60 * 60 * 1000).unref();
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await closeDatabase();
    process.exit(0);
  });
}

main().catch((error) => {
  console.error("Failed to start VisionQuest API:", error.message);
  process.exit(1);
});