import { MongoClient } from "mongodb";

import { DB_NAME, MONGO_URL } from "./config.js";

let client = null;
let database = null;

export async function connectDatabase() {
  client = new MongoClient(MONGO_URL, {
    serverSelectionTimeoutMS: 4000,
    promoteBuffers: true,
  });
  await client.connect();
  database = client.db(DB_NAME);
  await ensureIndexes();
  await backfillXpAwards();
  return database;
}

export function db() {
  if (!database) throw new Error("Database is not connected.");
  return database;
}

export const users = () => db().collection("users");
export const tasks = () => db().collection("tasks");
export const events = () => db().collection("events");
export const sessions = () => db().collection("sessions");
export const photoRetention = () => db().collection("photo_retention");
export const passwordResets = () => db().collection("password_resets");

async function backfillXpAwards() {
  const docs = await tasks().find({ completedDates: { $ne: [] } }).toArray();
  const operations = [];

  for (const task of docs) {
    const current = task.xpAwards && typeof task.xpAwards === "object" ? task.xpAwards : {};
    const next = { ...current };
    let changed = false;

    for (const date of new Set(task.completedDates ?? [])) {
      const recorded = next[date];
      if (recorded === undefined || recorded === null || !Number.isFinite(Number(recorded))) {
        next[date] = Math.max(0, Number(task.xpReward) || 0);
        changed = true;
      }
    }

    if (changed) {
      operations.push({
        updateOne: {
          filter: { _id: task._id },
          update: { $set: { xpAwards: next } },
        },
      });
    }
  }

  if (operations.length) await tasks().bulkWrite(operations, { ordered: false });
}

async function ensureIndexes() {
  const indexes = await users().listIndexes().toArray().catch(() => []);
  const emailIndex = indexes.find((index) => index.name === "email_1");
  if (emailIndex && !emailIndex.partialFilterExpression) {
    await users().dropIndex("email_1");
  }
  await users().createIndex(
    { email: 1 },
    { unique: true, partialFilterExpression: { passwordHash: { $type: "string" } } }
  );

  await events().updateMany({ __v: { $exists: false } }, { $set: { __v: 0 } });

  await Promise.all([
    db().collection("rate_limits").createIndex({ resetAt: 1 }, { expireAfterSeconds: 0 }),
    tasks().createIndex({ userId: 1 }),
    events().createIndex({ userId: 1 }),
    sessions().createIndex({ token: 1 }, { unique: true }),
    sessions().createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    photoRetention().createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    passwordResets().createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    users().createIndex({ isDemo: 1, createdAt: 1 }),
  ]);
}

export async function closeDatabase() {
  if (client) await client.close();
  client = null;
  database = null;
}
