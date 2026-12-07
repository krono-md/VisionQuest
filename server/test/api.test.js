import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, test } from "node:test";

import { MongoClient } from "mongodb";

const MONGO_URL = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017";
const TEST_DB = "visionquest_test";

process.env.MONGODB_DB = TEST_DB;
process.env.NODE_ENV = "test";
process.env.PHOTO_STORAGE = "mongodb";

const { createApp } = await import("../src/app.js");
const { closeDatabase, connectDatabase } = await import("../src/db.js");
const { toggleTask } = await import("../src/domain.js");
const { ensureUploadDir } = await import("../src/photos.js");
const { MAX_ACTIVE_QUESTS } = await import("../src/config.js");

let BASE;
let server;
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

before(async () => {
 const client = new MongoClient(MONGO_URL, { serverSelectionTimeoutMS: 4000 });
 await client.connect();
 await client.db(TEST_DB).dropDatabase();
 await client.close();

 await connectDatabase();
 await ensureUploadDir();
 server = createApp().listen(0);
 await once(server, "listening");
 BASE = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
 if (server) {
 await new Promise((resolve) => server.close(resolve));
 }
 await closeDatabase();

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

test("a quest toggle cannot overlap another toggle", async () => {
 jar = ownerJar;
 const { tasks } = await import("../src/db.js");
 const created = await call("/tasks", {
 method: "POST",
 body: { title: "Toggle lock", frequency: "daily", taskType: "habit", xpReward: 5 },
 });
 assert.equal(created.status, 201);
 const taskId = created.body.task.id;

 await tasks().updateOne(
 { _id: taskId },
 { $set: { toggleLock: "test-lock", toggleLockedAt: new Date() } }
 );

 const blocked = await call(`/tasks/${taskId}/toggle`, { method: "POST", body: {} });
 assert.equal(blocked.status, 409);
 const session = await call("/auth/session");
 const stillOpen = session.body.tasks.find((task) => task.id === taskId);
 assert.equal(stillOpen.completedDates.length, 0);

 await tasks().updateOne(
 { _id: taskId },
 { $unset: { toggleLock: "", toggleLockedAt: "" } }
 );
 const toggled = await call(`/tasks/${taskId}/toggle`, { method: "POST", body: {} });
 assert.equal(toggled.status, 200);
 assert.equal(toggled.body.task.completedDates.length, 1);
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

test("a stale CSRF cookie without a session is cleared", async () => {
  const response = await fetch(`${BASE}/auth/session`, { headers: { cookie: "vq_csrf=leftover" } });
  assert.equal(response.status, 401);
  const cleared = response.headers.getSetCookie().map((cookie) => cookie.split(";")[0]);
  assert.deepEqual(cleared, ["vq_session=", "vq_csrf="]);
});

test("a stale editor save keeps rows added elsewhere", async () => {
  jar = ownerJar;
  const created = await call("/events", {
    method: "POST",
    body: { title: "Shared list", eventType: "Other", startDate: "2026-12-03", items: [{ id: "itemone01", text: "Keep" }] },
  });
  assert.equal(created.status, 201);
  const eventId = created.body.event.id;

  await call(`/events/${eventId}/items`, { method: "POST", body: { id: "itemtwo02", text: "Added elsewhere" } });
  await call(`/events/${eventId}/items/itemone01/toggle`, { method: "POST", body: {} });

  const saved = await call(`/events/${eventId}`, {
    method: "PATCH",
    body: { title: "Shared list", items: [{ id: "itemone01", text: "Keep", done: false }] },
  });
  const items = saved.body.event.items.map((item) => `${item.id}:${item.done}`).sort();
  assert.deepEqual(items, ["itemone01:true", "itemtwo02:false"]);
});

test("a malformed body gets a JSON error instead of the SPA page", async () => {
 const response = await fetch(`${BASE}/auth/login`, {
 method: "POST",
 headers: { "content-type": "application/json" },
 body: "{",
 });
 assert.equal(response.status, 400);
 assert.match(response.headers.get("content-type") ?? "", /application\/json/);
 const body = await response.json();
 assert.ok(typeof body.error === "string" && body.error.length > 0);
});

test("toggling a quest cannot reroll its collectible", async () => {
  jar = ownerJar;

  let taskId = null;
  let first = null;
  for (let attempt = 0; attempt < 40 && !first; attempt++) {
    const seeded = await call("/tasks", {
      method: "POST",
      body: { title: `Reroll check ${attempt}`, description: "", taskType: "habit", frequency: "daily", xpReward: 10 },
    });
    assert.equal(seeded.status, 201);
    const toggled = await call(`/tasks/${seeded.body.task.id}/toggle`, { method: "POST", body: {} });
    assert.equal(toggled.status, 200);
    if (toggled.body.lastAward?.drop) {
      taskId = seeded.body.task.id;
      first = toggled;
    }
  }
  assert.ok(first, "a collectible should drop within 40 toggles");

  const expectedItem = first.body.lastAward.drop.itemId;
  const expectedXP = first.body.user.totalXP;
  const countOf = (user) => Object.values(user.collectibles ?? {}).reduce((sum, n) => sum + n, 0);
  const expectedCount = countOf(first.body.user);

  for (let round = 0; round < 5; round++) {
    const reopened = await call(`/tasks/${taskId}/toggle`, { method: "POST", body: {} });
    assert.equal(reopened.status, 200);
    assert.equal(reopened.body.lastAward, null);

    const again = await call(`/tasks/${taskId}/toggle`, { method: "POST", body: {} });
    assert.equal(again.status, 200);
    assert.equal(again.body.lastAward.drop.itemId, expectedItem);
    assert.equal(countOf(again.body.user), expectedCount);
    assert.equal(again.body.user.totalXP, expectedXP);
  }
});

test("collectible drops stop after the daily cap", async () => {
  jar = {};
  const email = `capped-${Date.now()}@example.com`;
  const response = await fetch(`${BASE}/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Capped", email, password: "secret123" }),
  });
  assert.equal(response.status, 201);
  absorb(setCookies(response));

  let drops = 0;
  for (let index = 0; index < 6; index++) {
    const created = await call("/tasks", {
      method: "POST",
      body: {
        title: `Cap check ${index}`,
        description: "",
        taskType: "habit",
        frequency: "daily",
        xpReward: 10,
      },
    });
    assert.equal(created.status, 201);
    const completed = await call(`/tasks/${created.body.task.id}/toggle`, {
      method: "POST",
      body: {},
    });
    assert.equal(completed.status, 200);

    if (index < 5) {
      assert.ok(completed.body.lastAward.drop, "a drop is awarded below the cap");
      assert.equal(completed.body.lastAward.collectibleCapped, false);
      drops++;
    } else {
      assert.equal(completed.body.lastAward.drop, null);
      assert.equal(completed.body.lastAward.collectibleCapped, true);
    }
  }

  const session = await call("/auth/session");
  const collected = Object.values(session.body.user.collectibles ?? {}).reduce(
    (sum, count) => sum + count,
    0
  );
  assert.equal(drops, 5);
  assert.equal(collected, 5);
});

test("undoing a completed quest cannot farm collectibles", async () => {
 jar = ownerJar;
 const created = await call("/tasks", {
 method: "POST",
 body: { title: "Farm check", description: "", taskType: "habit", frequency: "daily", xpReward: 10 },
 });
 assert.equal(created.status, 201);
 const taskId = created.body.task.id;

 const completed = await call(`/tasks/${taskId}/toggle`, { method: "POST", body: {} });
 assert.equal(completed.status, 200);
 const before = {
 xp: completed.body.user.totalXP,
 collectibles: Object.values(completed.body.user.collectibles ?? {}).reduce((sum, n) => sum + n, 0),
 collectiblesMap: completed.body.user.collectibles ?? {},
 };
 const snapshot = completed.body.task;

 for (let round = 0; round < 3; round++) {
 const removed = await call(`/tasks/${taskId}`, { method: "DELETE" });
 assert.equal(removed.status, 200);
 assert.equal(typeof removed.body.undoToken, "string");

 const forged = await call("/tasks", { method: "POST", body: snapshot });
 assert.equal(forged.status, 403);

 const guessed = await call("/tasks", {
 method: "POST",
 body: { ...snapshot, undoToken: "not-the-token" },
 });
 assert.equal(guessed.status, 403);

 const restored = await call("/tasks", {
 method: "POST",
 body: { ...snapshot, undoToken: removed.body.undoToken },
 });
 assert.equal(restored.status, 201);
 assert.equal(restored.body.task.id, taskId);
 assert.equal(restored.body.user.totalXP, before.xp, `restore round ${round} total XP`);
 assert.deepEqual(restored.body.task.completedDates, snapshot.completedDates);
 assert.deepEqual(restored.body.task.xpAwards, snapshot.xpAwards);

 const session = await call("/auth/session");
 const collectibles = Object.values(session.body.user.collectibles ?? {}).reduce((sum, n) => sum + n, 0);
 assert.deepEqual(session.body.user.collectibles, before.collectiblesMap, `round ${round} map`);
 assert.equal(session.body.user.totalXP, before.xp, `round ${round} total XP`);
 assert.equal(collectibles, before.collectibles, `round ${round} collectibles`);
 }
});

test("undoing a quest keeps the equipped runner", () => {
  const today = "2026-12-06";
  const task = {
    _id: "runner-quest",
    title: "Runner check",
    frequency: "daily",
    taskType: "habit",
    xpReward: 20,
    completedDates: [today],
    xpAwards: { [today]: 20 },
  };
  const user = {
    _id: "runner-user",
    totalXP: 100,
    unlockedBadges: [],
    xpToday: { date: today, earned: 20 },
    journey: {
      characterId: "totem",
      initialized: true,
      unlocked: ["pebble", "wedge", "scout", "stack", "totem"],
      awards: { [task._id]: { [today]: { meters: 47_000, multiplier: 1.5 } } },
    },
  };

  const result = toggleTask({ user, tasks: [task], events: [], task, today });

  assert.equal(result.user.journey.characterId, "totem");
  assert.ok(result.user.journey.unlocked.includes("totem"));
});

test("undoing a completed quest revokes the badges it unlocked", async () => {
  jar = {};
  const email = `badge-undo-${Date.now()}@example.com`;
  const registered = await fetch(`${BASE}/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Badge Undo", email, password: "secret123" }),
  });
  assert.equal(registered.status, 201);
  absorb(setCookies(registered));

  const created = await call("/tasks", {
    method: "POST",
    body: { title: "Badge undo check", description: "", taskType: "habit", frequency: "daily", xpReward: 10 },
  });
  assert.equal(created.status, 201);
  const taskId = created.body.task.id;

  const completed = await call(`/tasks/${taskId}/toggle`, { method: "POST", body: {} });
  assert.equal(completed.status, 200);
  assert.ok(completed.body.user.unlockedBadges.includes("first-task"));

  const undone = await call(`/tasks/${taskId}/toggle`, { method: "POST", body: {} });
  assert.equal(undone.status, 200);
  assert.equal(undone.body.user.unlockedBadges.includes("first-task"), false);

  const session = await call("/auth/session");
  assert.equal(session.body.user.unlockedBadges.includes("first-task"), false);
});

test("deleting an event keeps its album available for undo", async () => {
 jar = {};
 const email = `photo-undo-${Date.now()}@example.com`;
 const registered = await fetch(`${BASE}/auth/register`, {
 method: "POST",
 headers: { "content-type": "application/json" },
 body: JSON.stringify({ name: "Photo Undo", email, password: "secret123" }),
 });
 assert.equal(registered.status, 201);
 absorb(setCookies(registered));

 const created = await call("/events", {
 method: "POST",
 body: { title: "Photo undo", eventType: "Other", startDate: "2026-12-10", items: [] },
 });
 assert.equal(created.status, 201);
 const eventId = created.body.event.id;

 const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x00, 0x00, 0x00]).toString("base64");
 const uploaded = await call(`/events/${eventId}/photos`, {
 method: "POST",
 body: {
 width: 4,
 height: 4,
 photo: `data:image/jpeg;base64,${jpeg}`,
 thumb: `data:image/jpeg;base64,${jpeg}`,
 },
 });
 assert.equal(uploaded.status, 201);
 assert.equal(uploaded.body.event.photos.length, 1);

 const deleted = await call(`/events/${eventId}`, { method: "DELETE" });
 assert.equal(deleted.status, 200);

 const restored = await call("/events", { method: "POST", body: deleted.body.event });
 assert.equal(restored.status, 201);
 assert.equal(restored.body.event.photos.length, 1, "undo should still see the photo file");

 const origin = BASE.replace(/\/api$/, "");
 const photoUrl = origin + restored.body.event.photos[0].src;
 const anonymous = await fetch(photoUrl);
 assert.equal(anonymous.status, 401);
 const image = await fetch(photoUrl, { headers: { cookie: cookieHeader() } });
 assert.equal(image.status, 200);
});

test("the demo email is reserved and cleanup leaves real accounts alone", async () => {
 const { users } = await import("../src/db.js");
 const registered = await fetch(`${BASE}/auth/register`, {
 method: "POST",
 headers: { "content-type": "application/json" },
 body: JSON.stringify({
 name: "Demo Email",
 email: "demo@visionquest.app",
 password: "secret123",
 }),
 });
 assert.equal(registered.status, 409);

 const realAccount = {
 _id: "demo-email-real-account",
 email: "demo@visionquest.app",
 name: "Real account",
 passwordHash: "not-a-real-password-hash",
 isDemo: false,
 createdAt: new Date().toISOString(),
 };
 await users().insertOne(realAccount);

 jar = {};
 const demo = await call("/auth/demo", { method: "POST", body: {} });
 assert.equal(demo.status, 200);
 assert.ok(await users().findOne({ _id: realAccount._id }), "real account must survive demo cleanup");
 await users().deleteOne({ _id: realAccount._id });
});

test("event dates are validated on the server", async () => {
 jar = ownerJar;
 const invalid = await call("/events", {
 method: "POST",
 body: { title: "Bad date", eventType: "Other", startDate: "2026-02-31", items: [] },
 });
 assert.equal(invalid.status, 400);

 const backwards = await call("/events", {
 method: "POST",
 body: {
 title: "Backwards",
 eventType: "Other",
 startDate: "2026-12-10",
 endDate: "2026-12-01",
 items: [],
 },
 });
 assert.equal(backwards.status, 400);

 const range = await call("/events", {
 method: "POST",
 body: {
 title: "Date range",
 eventType: "Other",
 startDate: "2026-12-10",
 endDate: "2026-12-12",
 items: [],
 },
 });
 assert.equal(range.status, 201);
 const moved = await call(`/events/${range.body.event.id}`, {
 method: "PATCH",
 body: { startDate: "2026-12-14" },
 });
 assert.equal(moved.status, 400);
});

test("logout clears the session", async () => {
  jar = ownerJar;
  const response = await call("/auth/logout", { method: "POST", body: {} });
  assert.equal(response.status, 200);
  const session = await call("/auth/session");
  assert.equal(session.status, 401);
});
test("a password reset link works once and signs out every session", async () => {
  const email = `reset${Date.now()}@example.com`;
  const password = "firstpass1";

  jar = {};
  const registered = await call("/auth/register", {
    method: "POST",
    body: { name: "Reset Tester", email, password },
  });
  assert.equal(registered.status, 201);
  const firstSession = { ...jar };

  const asked = await call("/auth/password/forgot", { method: "POST", body: { email } });
  assert.equal(asked.status, 200);
  assert.equal(asked.body.ok, true);
  assert.match(asked.body.message, /reset link/i);

  const unknown = await call("/auth/password/forgot", {
    method: "POST",
    body: { email: `nobody${Date.now()}@example.com` },
  });
  assert.equal(unknown.status, 200);
  assert.deepEqual(unknown.body.message, asked.body.message);

  const { passwordResets } = await import("../src/db.js");
  const pending = await passwordResets().findOne({ email });
  assert.ok(pending, "a reset token is stored hashed, not in the body");
  assert.equal(typeof pending._id, "string");
  assert.equal(pending._id.length, 64);

  jar = {};
  const weak = await call("/auth/password/reset", {
    method: "POST",
    body: { token: "nope", password: "short" },
  });
  assert.equal(weak.status, 400);

  const forged = await call("/auth/password/reset", {
    method: "POST",
    body: { token: "0".repeat(64), password: "secondpass1" },
  });
  assert.equal(forged.status, 400);

  jar = firstSession;
  const stillIn = await call("/auth/session");
  assert.equal(stillIn.status, 200, "requesting a link does not sign anyone out");

  jar = {};
  const { newResetToken, resetLink } = await import("../src/mail.js");
  const { hashToken } = await import("../src/tokens.js");
  const issued = newResetToken();
  assert.equal(resetLink(issued).includes("email="), false, "reset links must not expose the email");
  await passwordResets().deleteMany({ email });
  await passwordResets().insertOne({
    _id: hashToken(issued),
    userId: (await (await import("../src/db.js")).users().findOne({ email }))._id,
    email,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 60_000),
  });

  const accepted = await call("/auth/password/reset", {
    method: "POST",
    body: { token: issued, password: "secondpass1" },
  });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.body.email, email);

  const reused = await call("/auth/password/reset", {
    method: "POST",
    body: { token: issued, password: "thirdpass1" },
  });
  assert.ok([400, 429].includes(reused.status), `a reset link works exactly once (${reused.status})`);

  jar = firstSession;
  const kicked = await call("/auth/session");
  assert.equal(kicked.status, 401, "resetting signs out every device");

  jar = {};
  const oldPassword = await call("/auth/login", { method: "POST", body: { email, password } });
  assert.equal(oldPassword.status, 401);
  const newPassword = await call("/auth/login", {
    method: "POST",
    body: { email, password: "secondpass1" },
  });
  assert.equal(newPassword.status, 200);
});

test("closing an account needs the password and clears its data", async () => {
  const email = `close${Date.now()}@example.com`;
  const password = "closepass1";

  jar = {};
  const registered = await call("/auth/register", {
    method: "POST",
    body: { name: "Close Tester", email, password },
  });
  assert.equal(registered.status, 201);
  const userId = registered.body.user.id;
  const { db } = await import("../src/db.js");
  const storedPhotos = db().collection("photo_files");
  await storedPhotos.insertOne({
    _id: `${userId}/album123/photo123`,
    userId,
    eventId: "album123",
    data: Buffer.from([0xff]),
    savedAt: new Date(),
  });

  const created = await call("/tasks", {
    method: "POST",
    body: { title: "Wash the van", frequency: "daily", taskType: "habit", xpReward: 10 },
  });
  assert.equal(created.status, 201);

  const wrong = await call("/me", { method: "DELETE", body: { password: "not-the-password" } });
  assert.equal(wrong.status, 403);

  const removed = await call("/me", { method: "DELETE", body: { password } });
  assert.equal(removed.status, 200);
  assert.equal(await storedPhotos.countDocuments({ userId }), 0, "account deletion removes its photos");

  const gone = await call("/auth/session");
  assert.equal(gone.status, 401);

  jar = {};
  const retry = await call("/auth/login", { method: "POST", body: { email, password } });
  assert.equal(retry.status, 401);
});

test("deleting a quest keeps the account completion total", async () => {
  const email = `quest-delete-${Date.now()}@example.com`;
  jar = {};
  const registered = await call("/auth/register", {
    method: "POST",
    body: { name: "Quest Delete", email, password: "deletepass1" },
  });
  assert.equal(registered.status, 201);

  const created = await call("/tasks", {
    method: "POST",
    body: { title: "Keep the count", frequency: "daily", taskType: "habit", xpReward: 10 },
  });
  assert.equal(created.status, 201);

  const completed = await call(`/tasks/${created.body.task.id}/toggle`, { method: "POST", body: {} });
  assert.equal(completed.status, 200);

  const { users } = await import("../src/db.js");
  const before = await users().findOne({ email });
  assert.equal(before.completedCount, 1);

  const deleted = await call(`/tasks/${created.body.task.id}`, { method: "DELETE" });
  assert.equal(deleted.status, 200);

  const after = await users().findOne({ email });
  assert.equal(after.completedCount, 1, "deleting a quest must not erase completion history");
});

test("an account cannot stockpile more open quests than the cap allows", async () => {
  const email = `quest-cap-${Date.now()}@example.com`;
  jar = {};
  const registered = await call("/auth/register", {
    method: "POST",
    body: { name: "Quest Cap", email, password: "cappassword1" },
  });
  assert.equal(registered.status, 201);

  const create = (title) =>
    call("/tasks", {
      method: "POST",
      body: { title, frequency: "one-time", taskType: "habit", xpReward: 10 },
    });

  // Registration seeds starter quests, so the baseline is not zero.
  const { users, tasks } = await import("../src/db.js");
  const account = await users().findOne({ email });
  const owned = await tasks().countDocuments({ userId: account._id });

  for (let i = 0; i < MAX_ACTIVE_QUESTS - owned; i++) {
    const created = await create(`Extra ${i}`);
    assert.equal(created.status, 201, `quest ${i} should be accepted`);
  }

  const refused = await create("One too many");
  assert.match(String(refused.body?.error ?? ""), /open quests/i);

  // Completing one frees a slot: the cap counts open work, not lifetime history.
  const first = await tasks().findOne({ userId: account._id });
  const completed = await call(`/tasks/${first._id}/toggle`, { method: "POST", body: {} });
  assert.equal(completed.status, 200);

  const afterCompleting = await create("Room for one more");
  assert.equal(afterCompleting.status, 201, "a finished quest must free its slot");
});

test("rate limit buckets are shared through MongoDB", async () => {
  const { rateLimit, resetRateLimits } = await import("../src/rate-limit.js");
  await resetRateLimits();

  const name = `persist-${Date.now()}`;
  const request = { ip: "203.0.113.9", socket: {} };
  const run = async (limiter) => {
    let allowed = false;
    const response = {
      statusCode: 200,
      headers: {},
      set(key, value) {
        this.headers[key] = value;
        return this;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };
    await limiter(request, response, () => {
      allowed = true;
    });
    return { allowed, response };
  };

  const firstLimiter = rateLimit({ name, max: 2, windowMs: 60000 });
  assert.equal((await run(firstLimiter)).allowed, true);
  assert.equal((await run(firstLimiter)).allowed, true);
  const blocked = await run(firstLimiter);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.response.statusCode, 429);
  assert.ok(Number(blocked.response.headers["Retry-After"]) > 0);

  const secondLimiter = rateLimit({ name, max: 2, windowMs: 60000 });
  assert.equal((await run(secondLimiter)).allowed, false);

  await resetRateLimits();
});
