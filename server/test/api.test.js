import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";

import { MongoClient } from "mongodb";

const here = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(here, "..");
const PORT = 4123;
const BASE = `http://127.0.0.1:${PORT}/api`;
const MONGO_URL = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017";
const TEST_DB = "visionquest_test";

let child;
let jar = {};
let ownerJar = {};
let firstJar = {};
let secondJar = {};

function absorb(setCookie) {
  for (const raw of setCookie) {
    const [pair] = raw.split(";");
    const index = pair.indexOf("=");
    if (index === -1) continue;
    const name = pair.slice(0, index).trim();
    const value = pair.slice(index + 1).trim();
    if (value === "") delete jar[name];
    else jar[name] = value;
  }
}

function cookieHeader() {
  return Object.entries(jar).map(([name, value]) => `${name}=${value}`).join("; ");
}

async function call(route, { method = "GET", body, csrf = true, headers = {} } = {}) {
  const cookie = cookieHeader();
  const response = await fetch(BASE + route, {
    method,
    headers: {
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...headers,
      ...(cookie ? { cookie } : {}),
      ...(csrf && jar.vq_csrf ? { "x-vq-csrf": jar.vq_csrf } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  absorb(response.headers.getSetCookie());
  return { status: response.status, body: await response.json().catch(() => null) };
}

function setCookies(response) {
  return response.headers.getSetCookie();
}

async function waitForHealth() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(`${BASE}/health`);
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("The test API did not start.");
}

before(async () => {
  const client = new MongoClient(MONGO_URL, { serverSelectionTimeoutMS: 4000 });
  await client.connect();
  await client.db(TEST_DB).dropDatabase();
  await client.close();

  child = spawn(process.execPath, ["src/index.js"], {
    cwd: serverRoot,
    env: { ...process.env, PORT: String(PORT), MONGODB_DB: TEST_DB, NODE_ENV: "test" },
    stdio: ["ignore", "ignore", "inherit"],
  });
  await waitForHealth();
});

after(async () => {
  if (child && child.exitCode === null) {
    child.kill();
    await once(child, "exit").catch(() => {});
  }
  const client = new MongoClient(MONGO_URL, { serverSelectionTimeoutMS: 4000 });
  await client.connect();
  await client.db(TEST_DB).dropDatabase();
  await client.close();
});

test("register issues an httpOnly session cookie, never a token in the body", async () => {
  jar = {};
  const email = `owner1796309964965@example.com`;
  const response = await fetch(`${BASE}/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Owner", email, password: "secret123" }),
  });
  const cookies = setCookies(response);
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal("token" in body, false);
  assert.ok(cookies.some((cookie) => cookie.startsWith("vq_session=") && cookie.includes("HttpOnly")));
  assert.ok(cookies.some((cookie) => cookie.startsWith("vq_csrf=") && !cookie.includes("HttpOnly")));
  absorb(cookies);
  ownerJar = { ...jar };
});

test("the session resolves from the cookie alone", async () => {
  const response = await call("/auth/session");
  assert.equal(response.status, 200);
  assert.equal(response.body.user.email.endsWith("@example.com"), true);
});

test("unsafe requests are refused without the CSRF header", async () => {
  const response = await call("/tasks", {
    method: "POST",
    body: { title: "Forged", frequency: "daily", taskType: "habit", xpReward: 5 },
    csrf: false,
  });
  assert.equal(response.status, 403);
});

test("quest writes succeed with the CSRF header", async () => {
  const created = await call("/tasks", {
    method: "POST",
    body: { title: "Cookie quest", frequency: "daily", taskType: "habit", xpReward: 5 },
  });
  assert.equal(created.status, 201);

  const toggled = await call(`/tasks/${created.body.task.id}/toggle`, { method: "POST", body: {} });
  assert.equal(toggled.status, 200);
  assert.equal(toggled.body.user.totalXP, 5);
});

test("checklist writes are per item and keep concurrent progress", async () => {
  const created = await call("/events", {
    method: "POST",
    body: {
      title: "Checklist",
      eventType: "Other",
      startDate: "2026-12-03",
      items: [
        { id: "itemaaaa", text: "First" },
        { id: "itembbbb", text: "Second" },
      ],
    },
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const eventId = created.body.event.id;

  const toggled = await call(`/events/${eventId}/items/itemaaaa/toggle`, { method: "POST", body: {} });
  assert.equal(toggled.body.event.items.find((item) => item.id === "itemaaaa").done, true);

  const stale = await call(`/events/${eventId}`, {
    method: "PATCH",
    body: { title: "Checklist", items: [{ id: "itemaaaa", text: "First", done: false }] },
  });
  assert.equal(stale.body.event.items.find((item) => item.id === "itemaaaa").done, true);

  const [one, two] = await Promise.all([
    call(`/events/${eventId}/items`, { method: "POST", body: { id: "itemcccc", text: "Parallel one" } }),
    call(`/events/${eventId}/items`, { method: "POST", body: { id: "itemdddd", text: "Parallel two" } }),
  ]);
  assert.equal(one.status, 201);
  assert.equal(two.status, 201);

  const addedAgain = await call(`/events/${eventId}/items`, { method: "POST", body: { id: "itemcccc", text: "Parallel one" } });
  assert.equal(addedAgain.status, 201);
  assert.equal(addedAgain.body.event.items.filter((item) => item.id === "itemcccc").length, 1);

  const beforeRename = await call("/auth/session");
  const current = beforeRename.body.events.find((event) => event.id === eventId) ?? { items: [] };
  assert.ok(current.items.some((item) => item.id === "itembbbb"), "seeded item should survive the writes");

  const renamed = await call(`/events/${eventId}/items/itembbbb`, { method: "PATCH", body: { text: "Renamed" } });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.body.event.items.find((item) => item.id === "itembbbb").text, "Renamed");

  const removed = await call(`/events/${eventId}/items/itemaaaa`, { method: "DELETE" });
  assert.equal(removed.body.event.items.some((item) => item.id === "itemaaaa"), false);
  assert.equal(removed.body.event.items.some((item) => item.id === "itemcccc"), true);
  assert.equal(removed.body.event.items.some((item) => item.id === "itemdddd"), true);
});

test("demo visitors get private copies", async () => {
  jar = {};
  const first = await call("/auth/demo", { method: "POST", body: {}, csrf: false });
  assert.equal(first.status, 200);
  assert.equal(first.status, 200);
  firstJar = { ...jar };

  const second = await call("/auth/demo", { method: "POST", body: {}, csrf: false });
  secondJar = { ...jar };
  assert.equal(second.status, 200);
  assert.notEqual(first.body.user.id, second.body.user.id);
  assert.equal(second.body.user.email, "demo@visionquest.app");

  jar = firstJar;
  const quest = first.body.tasks.find((task) => task.frequency === "daily");
  const toggle = await call(`/tasks/${quest.id}/toggle`, { method: "POST", body: {} });
  assert.equal(toggle.status, 200);
  const firstXp = toggle.body.user.totalXP;

  jar = secondJar;
  const secondSession = await call("/auth/session");
  assert.equal(secondSession.status, 200);
  assert.notEqual(secondSession.body.user.id, first.body.user.id);
  assert.equal(firstXp > 0, true);
  // Demo data starts with history of its own; what must not carry over is the
  // tick the first visitor just made.
  const secondQuest = secondSession.body.tasks.find((task) => task.title === quest.title);
  assert.ok(secondQuest, "the second demo copy should carry its own quests");
  assert.equal(secondQuest.completedDates.includes(toggle.body.user.today), false);
  assert.notEqual(secondSession.body.user.totalXP, firstXp);

  const passwordLogin = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "demo@visionquest.app", password: "demo123" }),
  });
  assert.equal(passwordLogin.status, 401);
});

test("logout clears the session", async () => {
  jar = ownerJar;
  const response = await call("/auth/logout", { method: "POST", body: {} });
  assert.equal(response.status, 200);
  const session = await call("/auth/session");
  assert.equal(session.status, 401);
});