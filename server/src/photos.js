import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { events } from "./db.js";
import { HttpError } from "./http.js";

const here = path.dirname(fileURLToPath(import.meta.url));

export const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(here, "../uploads");

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_THUMB_BYTES = 1.5 * 1024 * 1024;

export function isSafeSegment(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{6,80}$/.test(value);
}

export async function ensureUploadDir() {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
}

function decodeJpeg(dataUrl, limit, label) {
  if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/jpeg;base64,")) {
    throw new HttpError(400, "Photos must be JPEG images.");
  }
  if (dataUrl.length > limit * 1.4) {
    throw new HttpError(413, `That ${label} is too large.`);
  }

  const buffer = Buffer.from(dataUrl.slice("data:image/jpeg;base64,".length), "base64");
  if (buffer.length > limit) {
    throw new HttpError(413, `That ${label} is too large.`);
  }
  if (buffer.length < 3 || buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) {
    throw new HttpError(400, "That photo could not be read.");
  }
  return buffer;
}

function photoDir(userId, eventId) {
  if (!isSafeSegment(userId) || !isSafeSegment(eventId)) {
    throw new HttpError(400, "Invalid photo location.");
  }
  return path.join(UPLOAD_DIR, userId, eventId);
}

export function photoUrls(userId, eventId, photoId) {
  if (!isSafeSegment(photoId)) throw new HttpError(400, "Invalid photo.");
  return {
    src: `/uploads/${userId}/${eventId}/${photoId}.jpg`,
    thumbSrc: `/uploads/${userId}/${eventId}/${photoId}-thumb.jpg`,
  };
}

export async function saveEventPhoto({ userId, eventId, photoId, photo, thumb }) {
  const full = decodeJpeg(photo, MAX_PHOTO_BYTES, "photo");
  const small = decodeJpeg(thumb, MAX_THUMB_BYTES, "thumbnail");
  const urls = photoUrls(userId, eventId, photoId);
  const dir = photoDir(userId, eventId);

  await fs.mkdir(dir, { recursive: true });
  const fullPath = path.join(dir, `${photoId}.jpg`);
  const thumbPath = path.join(dir, `${photoId}-thumb.jpg`);

  await fs.writeFile(fullPath, full, { flag: "wx" });
  try {
    await fs.writeFile(thumbPath, small, { flag: "wx" });
  } catch (error) {
    await fs.rm(fullPath, { force: true });
    throw error;
  }

  return urls;
}

export async function photoFileExists(userId, eventId, photoId) {
  try {
    const urls = photoUrls(userId, eventId, photoId);
    const file = path.join(UPLOAD_DIR, urls.src.replace(/^\/uploads\//, ""));
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

export async function removePhotoFiles(userId, eventId, photoId) {
  try {
    const dir = photoDir(userId, eventId);
    await Promise.allSettled([
      fs.rm(path.join(dir, `${photoId}.jpg`), { force: true }),
      fs.rm(path.join(dir, `${photoId}-thumb.jpg`), { force: true }),
    ]);
    await fs.rmdir(dir).catch(() => {});
  } catch {
    // Missing files are already gone.
  }
}

export async function removeEventUploads(userId, eventId) {
  try {
    await fs.rm(photoDir(userId, eventId), { recursive: true, force: true });
  } catch {
    // Nothing to remove.
  }
}

export async function removeUserUploads(userId) {
  if (!isSafeSegment(userId)) return;
  await fs.rm(path.join(UPLOAD_DIR, userId), { recursive: true, force: true }).catch(() => {});
}

// A deleted event keeps its files briefly so an undo restores the photos. Clean
// up folders that no longer belong to an event once they are a day old.
export async function pruneOrphanUploads() {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  let userDirs = [];
  try {
    userDirs = await fs.readdir(UPLOAD_DIR, { withFileTypes: true });
  } catch {
    return;
  }

  for (const userDir of userDirs) {
    if (!userDir.isDirectory() || !isSafeSegment(userDir.name)) continue;
    const userPath = path.join(UPLOAD_DIR, userDir.name);
    let eventDirs = [];
    try {
      eventDirs = await fs.readdir(userPath, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const eventDir of eventDirs) {
      if (!eventDir.isDirectory() || !isSafeSegment(eventDir.name)) continue;
      try {
        const stat = await fs.stat(path.join(userPath, eventDir.name));
        if (stat.mtimeMs > cutoff) continue;
        const exists = await events().countDocuments({
          _id: eventDir.name,
          userId: userDir.name,
        });
        if (!exists) {
          await fs.rm(path.join(userPath, eventDir.name), { recursive: true, force: true });
        }
      } catch {
        // Leave folders we cannot inspect.
      }
    }
  }
}