import { events, sessions, tasks, users } from "./db.js";
import { removeUserUploads } from "./photos.js";
import { DEMO_EMAIL, DEMO_TTL_MS, demoSeed } from "./seed.js";
import { uid } from "../../client/src/lib/id.js";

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
      photos: structuredClone(source.photos ?? []),
      coverPhotoId: source.coverPhotoId ?? null,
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

  const remapByTask = (source) => {
    const remapped = {};
    for (const [sourceId, days] of Object.entries(source ?? {})) {
      const id = taskIdMap.get(sourceId);
      if (id) remapped[id] = structuredClone(days);
    }
    return remapped;
  };

  const awards = remapByTask(template.user.journey?.awards);

  const user = {
    ...structuredClone(template.user),
    _id: userId,
    email: DEMO_EMAIL,
    passwordHash: null,
    isDemo: true,
    createdAt: now,
    journey: { ...structuredClone(template.user.journey), awards },
    collectibleAwards: remapByTask(template.user.collectibleAwards),
    collectibleHistory: remapByTask(template.user.collectibleHistory),
  };

  return { user, tasks: tasksClone, events: eventsClone };
}

export async function removeLegacySharedDemo() {
  const legacy = await users()
    .find({ email: DEMO_EMAIL, isDemo: true, passwordHash: { $type: "string" } })
    .toArray();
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