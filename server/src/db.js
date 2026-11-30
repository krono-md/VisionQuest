import { MongoClient } from "mongodb";

import { DB_NAME, MONGO_URL } from "./config.js";

let client = null;
let database = null;

export async function connectDatabase() {
  client = new MongoClient(MONGO_URL, { serverSelectionTimeoutMS: 4000 });
  await client.connect();
  database = client.db(DB_NAME);
  await ensureIndexes();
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

async function ensureIndexes() {
  await Promise.all([
    users().createIndex({ email: 1 }, { unique: true }),
    tasks().createIndex({ userId: 1 }),
    events().createIndex({ userId: 1 }),
    sessions().createIndex({ token: 1 }, { unique: true }),
    sessions().createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
}

export async function closeDatabase() {
  if (client) await client.close();
  client = null;
  database = null;
}
