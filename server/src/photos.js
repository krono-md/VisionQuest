import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { v2 as cloudinary } from "cloudinary";

import { db, events, photoRetention, users } from "./db.js";
import { HttpError } from "./http.js";
import { isEphemeralHost, resolvePhotoStorage } from "./photo-storage.js";

const here = path.dirname(fileURLToPath(import.meta.url));

export const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(here, "../uploads");

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_THUMB_BYTES = 1.5 * 1024 * 1024;
const CLOUDINARY_ROOT = "visionquest";
const ORPHAN_AGE_MS = 24 * 60 * 60 * 1000;
const DELETED_EVENT_RETENTION_MS = 5 * 60 * 1000;

let cloudinaryConfig = {};
try {
  cloudinaryConfig = cloudinary.config({ secure: true });
} catch (error) {
  throw new Error(`Cloudinary configuration is invalid: ${error.message}`);
}

const hasCloudinaryCredentials = Boolean(
  cloudinaryConfig.cloud_name && cloudinaryConfig.api_key && cloudinaryConfig.api_secret
);

if (process.env.CLOUDINARY_URL && !hasCloudinaryCredentials) {
  throw new Error(
    "CLOUDINARY_URL is set but could not be parsed. Use cloudinary://<api_key>:<api_secret>@<cloud_name>."
  );
}

export const PHOTO_STORAGE_RESOLUTION = resolvePhotoStorage({
 configured: process.env.PHOTO_STORAGE,
 cloudinaryReady: hasCloudinaryCredentials,
 production: process.env.NODE_ENV === "production",
 ephemeralHost: isEphemeralHost(),
});

export const PHOTO_STORAGE = PHOTO_STORAGE_RESOLUTION.storage;
export const IGNORED_LOCAL_STORAGE = PHOTO_STORAGE_RESOLUTION.ignoredLocal;

const FILES_COLLECTION = "photo_files";
const files = () => db().collection(FILES_COLLECTION);

export function isSafeSegment(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{6,80}$/.test(value);
}

export async function ensureUploadDir() {
  if (PHOTO_STORAGE === "cloudinary") return;
  if (PHOTO_STORAGE === "mongodb") {
    await files().createIndex({ _id: 1 });
    await files().createIndex({ userId: 1 });
    await files().createIndex({ eventId: 1 });
    await files().createIndex({ savedAt: 1 });
    return;
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
}

function fileId(userId, eventId, photoId) {
  if (!isSafeSegment(userId) || !isSafeSegment(eventId)) {
    throw new HttpError(400, "Invalid photo location.");
  }
  if (!isSafeSegment(photoId)) throw new HttpError(400, "Invalid photo.");
  return `${userId}/${eventId}/${photoId}`;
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

function cloudinaryIds(userId, eventId, photoId) {
  if (!isSafeSegment(userId) || !isSafeSegment(eventId)) {
    throw new HttpError(400, "Invalid photo location.");
  }
  if (!isSafeSegment(photoId)) throw new HttpError(400, "Invalid photo.");

  const base = `${CLOUDINARY_ROOT}/${userId}/${eventId}/${photoId}`;
  return {
    photo: base,
    thumb: `${base}-thumb`,
  };
}

function cloudinaryUrl(publicId) {
  return `https://res.cloudinary.com/${cloudinaryConfig.cloud_name}/image/upload/${publicId}.jpg`;
}

export function photoUrls(userId, eventId, photoId) {
  if (PHOTO_STORAGE === "cloudinary") {
    const ids = cloudinaryIds(userId, eventId, photoId);
    return {
      src: cloudinaryUrl(ids.photo),
      thumbSrc: cloudinaryUrl(ids.thumb),
    };
  }

  if (!isSafeSegment(photoId)) throw new HttpError(400, "Invalid photo.");
  if (PHOTO_STORAGE === "mongodb") {
    const id = fileId(userId, eventId, photoId);
    return {
      src: `/api/photos/${id}`,
      thumbSrc: `/api/photos/${id}-thumb`,
    };
  }
  return {
    src: `/uploads/${userId}/${eventId}/${photoId}.jpg`,
    thumbSrc: `/uploads/${userId}/${eventId}/${photoId}-thumb.jpg`,
  };
}

export async function readPhoto(userId, eventId, photoId, variant) {
  if (PHOTO_STORAGE === "mongodb") {
    const id = fileId(userId, eventId, photoId);
    const doc = await files().findOne({ _id: variant === "thumb" ? `${id}-thumb` : id });
    return doc?.data ?? null;
  }
  if (!isSafeSegment(photoId)) throw new HttpError(400, "Invalid photo.");
  const suffix = variant === "thumb" ? "-thumb" : "";
  try {
    return await fs.readFile(path.join(photoDir(userId, eventId), `${photoId}${suffix}.jpg`));
  } catch {
    return null;
  }
}

function uploadCloudinary(buffer, publicId) {
  return new Promise((resolve, reject) => {
    const upload = cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: "image",
        format: "jpg",
        overwrite: false,
        invalidate: true,
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );

    upload.on("error", reject);
    upload.end(buffer);
  });
}

async function deleteCloudinaryAssets(publicIds) {
  try {
    await cloudinary.api.delete_resources(publicIds, {
      resource_type: "image",
      type: "upload",
      invalidate: true,
    });
  } catch (error) {
    console.warn(`Could not delete Cloudinary assets: ${error.message}`);
  }
}

async function deleteCloudinaryPrefix(prefix) {
  try {
    await cloudinary.api.delete_resources_by_prefix(prefix, {
      resource_type: "image",
      type: "upload",
      invalidate: true,
    });
  } catch (error) {
    console.warn(`Could not delete Cloudinary folder ${prefix}: ${error.message}`);
  }
}

export async function saveEventPhoto({ userId, eventId, photoId, photo, thumb }) {
  const full = decodeJpeg(photo, MAX_PHOTO_BYTES, "photo");
  const small = decodeJpeg(thumb, MAX_THUMB_BYTES, "thumbnail");

  if (PHOTO_STORAGE === "cloudinary") {
    const ids = cloudinaryIds(userId, eventId, photoId);
    let fullUpload = null;
    let thumbUpload = null;

    try {
      fullUpload = await uploadCloudinary(full, ids.photo);
      thumbUpload = await uploadCloudinary(small, ids.thumb);
    } catch (error) {
      console.error("Cloudinary photo upload failed:", error.message);
      await deleteCloudinaryAssets([ids.photo, ids.thumb]);
      throw new HttpError(502, "Could not save that photo.");
    }

    if (!fullUpload?.secure_url || !thumbUpload?.secure_url) {
      await deleteCloudinaryAssets([ids.photo, ids.thumb]);
      throw new HttpError(502, "Could not save that photo.");
    }

    return {
      src: fullUpload.secure_url,
      thumbSrc: thumbUpload.secure_url,
    };
  }

  const urls = photoUrls(userId, eventId, photoId);

  if (PHOTO_STORAGE === "mongodb") {
    const id = fileId(userId, eventId, photoId);
    await files().insertOne({ _id: id, userId, eventId, data: full, savedAt: new Date() });
    try {
      await files().insertOne({ _id: `${id}-thumb`, userId, eventId, data: small, savedAt: new Date() });
    } catch (error) {
      await files().deleteOne({ _id: id }).catch(() => {});
      throw error;
    }
    return urls;
  }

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
  const ids = cloudinaryIds(userId, eventId, photoId);

  if (PHOTO_STORAGE === "cloudinary") {
    try {
      const result = await cloudinary.api.resources_by_ids([ids.photo, ids.thumb], {
        resource_type: "image",
        type: "upload",
        max_results: 2,
      });
      return (result.resources ?? []).length === 2;
    } catch {
      return false;
    }
  }

  if (PHOTO_STORAGE === "mongodb") {
    const id = fileId(userId, eventId, photoId);
    const count = await files().countDocuments({ _id: { $in: [id, `${id}-thumb`] } }, { limit: 2 });
    return count === 2;
  }

  try {
    const dir = photoDir(userId, eventId);
    await Promise.all([
      fs.access(path.join(dir, `${photoId}.jpg`)),
      fs.access(path.join(dir, `${photoId}-thumb.jpg`)),
    ]);
    return true;
  } catch {
    return false;
  }
}

export async function removePhotoFiles(userId, eventId, photoId, { scoped = false } = {}) {
  if (PHOTO_STORAGE === "cloudinary") {
    const ids = cloudinaryIds(userId, eventId, photoId);
    await deleteCloudinaryAssets(scoped ? [ids.photo] : [ids.photo, ids.thumb]);
    return;
  }

  if (PHOTO_STORAGE === "mongodb") {
    const id = fileId(userId, eventId, photoId);
    const ids = scoped ? [id] : [id, `${id}-thumb`];
    await files().deleteMany({ _id: { $in: ids } }).catch(() => {});
    return;
  }

  try {
    const dir = photoDir(userId, eventId);
    const names = scoped ? [`${photoId}.jpg`] : [`${photoId}.jpg`, `${photoId}-thumb.jpg`];
    await Promise.allSettled(names.map((name) => fs.rm(path.join(dir, name), { force: true })));
    await fs.rmdir(dir).catch(() => {});
  } catch {

  }
}

export async function removeEventUploads(userId, eventId) {
  if (!isSafeSegment(userId) || !isSafeSegment(eventId)) return;

  if (PHOTO_STORAGE === "cloudinary") {
    await deleteCloudinaryPrefix(`${CLOUDINARY_ROOT}/${userId}/${eventId}/`);
    return;
  }

  if (PHOTO_STORAGE === "mongodb") {
    await files().deleteMany({ userId, eventId }).catch(() => {});
    return;
  }

  try {
    await fs.rm(photoDir(userId, eventId), { recursive: true, force: true });
  } catch {

  }
}

export async function holdDeletedEventUploads(userId, eventId) {
  const now = Date.now();
  await photoRetention().updateOne(
    { _id: eventId },
    {
      $set: {
        userId,
        deletedAt: new Date(now),
        expiresAt: new Date(now + DELETED_EVENT_RETENTION_MS),
      },
    },
    { upsert: true }
  );
}

export async function releaseDeletedEventUploads(eventId) {
  await photoRetention().deleteOne({ _id: eventId });
}

async function protectedEventIds() {
  const docs = await photoRetention()
    .find({ expiresAt: { $gt: new Date() } })
    .project({ _id: 1 })
    .toArray();
  return new Set(docs.map((doc) => doc._id));
}

export async function removeUserUploads(userId, eventId = null) {
  return removeUserAssetPrefix(isSafeSegment(userId) ? userId : null, eventId);
}

async function removeUserAssetPrefix(userId, eventId = null) {
  if (!userId) return;
  const scoped = eventId && isSafeSegment(eventId);

  if (PHOTO_STORAGE === "cloudinary") {
    await deleteCloudinaryPrefix(
      scoped ? `${CLOUDINARY_ROOT}/${userId}/${eventId}/` : `${CLOUDINARY_ROOT}/${userId}/`
    );
    return;
  }

  if (PHOTO_STORAGE === "mongodb") {
    await files().deleteMany(scoped ? { userId, eventId } : { userId }).catch(() => {});
    return;
  }

  const folder = scoped ? path.join(UPLOAD_DIR, userId, eventId) : path.join(UPLOAD_DIR, userId);
  await fs.rm(folder, { recursive: true, force: true }).catch(() => {});
}

async function cloudinarySubfolders(folder) {
  const result = await cloudinary.api.sub_folders(folder, { max_results: 500 });
  return Array.isArray(result?.folders) ? result.folders : [];
}

async function cloudinaryResources(prefix) {
  const result = await cloudinary.api.resources({
    type: "upload",
    resource_type: "image",
    prefix,
    max_results: 500,
  });
  return Array.isArray(result?.resources) ? result.resources : [];
}

async function pruneCloudinaryUploads() {
  const cutoff = Date.now() - ORPHAN_AGE_MS;
  const protectedIds = await protectedEventIds();
  let userFolders = [];

  try {
    userFolders = await cloudinarySubfolders(CLOUDINARY_ROOT);
  } catch (error) {
    console.warn(`Could not list Cloudinary folders: ${error.message}`);
    return;
  }

  for (const userFolder of userFolders) {
    const userId = String(userFolder?.name ?? "");
    if (!isSafeSegment(userId)) continue;
    const userPath = `${CLOUDINARY_ROOT}/${userId}`;

    let userExists = false;
    try {
      userExists = Boolean(await users().findOne({ _id: userId }, { projection: { _id: 1 } }));
    } catch {
      continue;
    }

    if (!userExists) {
      await deleteCloudinaryPrefix(`${userPath}/`);
      continue;
    }

    let eventFolders = [];
    try {
      eventFolders = await cloudinarySubfolders(userPath);
    } catch {
      continue;
    }

    for (const eventFolder of eventFolders) {
      const eventId = String(eventFolder?.name ?? "");
      if (!isSafeSegment(eventId)) continue;
      const prefix = `${userPath}/${eventId}/`;

      let eventExists = true;
      try {
        eventExists = Boolean(
          await events().countDocuments({ _id: eventId, userId })
        );
      } catch {
        continue;
      }
      if (eventExists || protectedIds.has(eventId)) continue;

      let assets = [];
      try {
        assets = await cloudinaryResources(prefix);
      } catch {
        continue;
      }
      if (!assets.length) continue;

      const times = assets
        .map((asset) => Date.parse(asset?.created_at ?? ""))
        .filter(Number.isFinite);
      const oldest = times.length ? Math.min(...times) : 0;
      if (oldest > cutoff) continue;

      await deleteCloudinaryPrefix(prefix);
    }
  }
}

async function pruneLocalUploads() {
  const cutoff = Date.now() - ORPHAN_AGE_MS;
  const protectedIds = await protectedEventIds();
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
        if (!exists && !protectedIds.has(eventDir.name)) {
          await fs.rm(path.join(userPath, eventDir.name), { recursive: true, force: true });
        }
      } catch {

      }
    }
  }
}

async function pruneMongoUploads() {
  const cutoff = new Date(Date.now() - ORPHAN_AGE_MS);
  const docs = await files().find({ savedAt: { $lt: cutoff } }).project({ _id: 1, userId: 1, eventId: 1 }).toArray();
  if (!docs.length) return;
  const protectedIds = await protectedEventIds();

  const liveEvents = new Set(
    (await events().find({ userId: { $in: [...new Set(docs.map((doc) => doc.userId))] } })
      .project({ _id: 1 })
      .toArray()).map((doc) => doc._id)
  );

  const stale = [
    ...new Set(
      docs
        .filter((doc) => !liveEvents.has(doc.eventId) && !protectedIds.has(doc.eventId))
        .map((doc) => doc._id)
    ),
  ];
  if (stale.length) await files().deleteMany({ _id: { $in: stale } });

  const userIds = [...new Set(docs.map((doc) => doc.userId))];
  const liveUsers = new Set(
    (await users().find({ _id: { $in: userIds } }).project({ _id: 1 }).toArray()).map((doc) => doc._id)
  );
  const orphanUsers = userIds.filter((userId) => !liveUsers.has(userId));
  if (orphanUsers.length) await files().deleteMany({ userId: { $in: orphanUsers } });
}

export async function pruneOrphanUploads() {
  if (PHOTO_STORAGE === "cloudinary") {
    await pruneCloudinaryUploads();
    return;
  }
  if (PHOTO_STORAGE === "mongodb") {
    await pruneMongoUploads();
    return;
  }
  await pruneLocalUploads();
}
