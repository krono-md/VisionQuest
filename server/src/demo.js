import { events, sessions, tasks, users } from "./db.js";
import { removeUserUploads } from "./photos.js";
import { DEMO_EMAIL, DEMO_TTL_MS, demoSeed } from "./seed.js";
import { uid } from "../../client/src/lib/id.js";

// Demo data is built in memory every time, never shared between visitors.
export function demoFromTemplate(template = demoSeed({ asTemplate: true })) {
  const userId = uid();
  const now = new Date().toISOString();

  const eventIdMap = new Map();
  const eventsClone = template.events.map((source) => {
    const id = uid();
    eventIdMap.set(source._id, id);
    return {
      ...structuredClone(source),
      _id: id,
      userId,
      items: (source.items ?? []).map((item) => ({ ...structuredClone(item), id: uid() })),
      photos: [],
      coverPhotoId: null,
      createdAt: now,
    };
  });

  const taskIdMap = new Map();
  const tasksClone = template.tasks.map((source) => {
    const id = uid();
    taskIdMap.set(source._id, id);
    return {
      ...structuredClone(source),
      _id: id,
      userId,
      eventId: source.eventId ? eventIdMap.get(source.eventId) ?? null : null,
      createdAt: now,
    };
  });

  const awards = {};
  for (const [sourceId, days] of Object.entries(template.user.journey?.awards ?? {})) {
    const id = taskIdMap.get(sourceId);
    if (id) awards[id] = structuredClone(days);
  }

  const user = {
    ...structuredClone(template.user),
    _id: userId,
    email: DEMO_EMAIL,
    passwordHash: null,
    isDemo: true,
    createdAt: now,
    journey: { ...structuredClone(template.user.journey), awards },
  };

  return { user, tasks: tasksClone, events: eventsClone };
}

export async function removeLegacySharedDemo() {
  const legacy = await users().find({ email: DEMO_EMAIL, passwordHash: { $type: "string" } }).toArray();
  for (const old of legacy) {
    await Promise.all([
      tasks().deleteMany({ userId: old._id }),
      events().deleteMany({ userId: old._id }),
      sessions().deleteMany({ userId: old._id }),
      users().deleteOne({ _id: old._id }),
      removeUserUploads(old._id),
    ]);
  }
}

// Demo copies are disposable. Anything older than a day is swept so the
// database does not grow one account per visitor forever.
export async function pruneDemoAccounts(maxAgeMs = DEMO_TTL_MS) {
  const stale = await users()
    .find({ isDemo: true, createdAt: { $lt: new Date(Date.now() - maxAgeMs).toISOString() } })
    .project({ _id: 1 })
    .toArray();

  for (const old of stale) {
    await Promise.all([
      tasks().deleteMany({ userId: old._id }),
      events().deleteMany({ userId: old._id }),
      sessions().deleteMany({ userId: old._id }),
      users().deleteOne({ _id: old._id, isDemo: true }),
      removeUserUploads(old._id),
    ]);
  }
}