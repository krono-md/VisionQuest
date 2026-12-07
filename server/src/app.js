import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import express from "express";

import { TRUST_PROXY } from "./config.js";
import { HttpError } from "./http.js";
import { CSRF_COOKIE, cookieOptions, requireAuth } from "./session.js";
import { authRouter } from "./routes/auth.js";
import { eventsRouter } from "./routes/events.js";
import { meRouter } from "./routes/me.js";
import { PHOTO_STORAGE, UPLOAD_DIR, isSafeSegment, readPhoto } from "./photos.js";
import { tasksRouter } from "./routes/tasks.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(here, "../../client/dist");

export function createApp() {
 const app = express();
 app.disable("x-powered-by");
 app.set("trust proxy", Number.isFinite(TRUST_PROXY) || TRUST_PROXY === true ? TRUST_PROXY : 1);
 app.use(express.json({ limit: "10mb" }));
 app.use(
 "/uploads",
 requireAuth,
 (req, res, next) => {
 const [userId] = req.path.split("/").filter(Boolean);
 if (userId !== req.userDoc._id) {
 res.status(404).json({ error: "Not found." });
 return;
 }
 next();
 },
 express.static(UPLOAD_DIR, {
 index: false,
 dotfiles: "deny",
 maxAge: "365d",
 immutable: true,
 })
 );
 app.use("/uploads", (req, res) => {
 res.status(404).json({ error: "Not found." });
 });

 app.get("/api/photos/:userId/:eventId/:file", requireAuth, async (req, res, next) => {
 try {
 const { userId, eventId } = req.params;
 if (userId !== req.userDoc._id) {
 res.status(404).json({ error: "Not found." });
 return;
 }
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
 "Cache-Control": "private, max-age=31536000, immutable",
 "Vary": "Cookie",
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

 app.use((error, req, res, next) => {
 if (res.headersSent) return next(error);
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

 if (fs.existsSync(path.join(clientDist, "index.html"))) {
 app.use(express.static(clientDist));
 app.get("*", (req, res) => {
 res.sendFile(path.join(clientDist, "index.html"));
 });
 }

 return app;
}
