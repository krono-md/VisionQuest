import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import express from "express";

import { PORT } from "./config.js";
import { closeDatabase, connectDatabase } from "./db.js";
import { HttpError } from "./http.js";
import { authRouter } from "./routes/auth.js";
import { eventsRouter } from "./routes/events.js";
import { meRouter } from "./routes/me.js";
import { PHOTO_STORAGE, UPLOAD_DIR, ensureUploadDir, pruneOrphanUploads } from "./photos.js";
import { tasksRouter } from "./routes/tasks.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(here, "../../client/dist");

const app = express();
app.disable("x-powered-by");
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
  console.log("Connected to MongoDB.");
  console.log(`Photo storage: ${PHOTO_STORAGE}.`);
  app.listen(PORT, () => {
    console.log(`VisionQuest API listening on http://127.0.0.1:${PORT}`);
  });
  setInterval(() => pruneOrphanUploads().catch(() => {}), 6 * 60 * 60 * 1000).unref();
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