export const RUN_FRAMES = ["run0", "run1", "run2"];

export const AVATAR_CELEBRATIONS = {
  pebble: { frames: ["jump", "talk", "show", "wide", "cheer1"], stepMs: 170, holdMs: 300 },
  wedge: { frames: ["wide", "talk", "jump", "cheer1"], stepMs: 230, holdMs: 340 },
  pillar: { frames: ["talk", "wide", "jump", "cheer1"], stepMs: 260, holdMs: 360 },
  scout: { frames: ["show", "jump", "talk", "cheer1"], stepMs: 160, holdMs: 300 },
  stack: { frames: ["wide", "talk", "jump", "cheer1"], stepMs: 300, holdMs: 400 },
  totem: { frames: ["think", "wide", "jump", "cheer1"], stepMs: 240, holdMs: 340 },
};

export function celebrationFor(characterId) {
  return AVATAR_CELEBRATIONS[characterId] ?? AVATAR_CELEBRATIONS.pebble;
}

export function celebrationDuration(characterId) {
  const celebration = celebrationFor(characterId);
  return (celebration.frames.length - 1) * celebration.stepMs + celebration.holdMs;
}

export function celebrationIndexAt(characterId, elapsedMs) {
  const celebration = celebrationFor(characterId);
  const index = Math.floor(Math.max(0, elapsedMs) / celebration.stepMs);
  return Math.min(index, celebration.frames.length - 1);
}

const preloads = new Map();

export function preloadAvatarFrames(characterId) {
  if (typeof Image === "undefined") return Promise.resolve();
  if (preloads.has(characterId)) return preloads.get(characterId);

  const frames = ["idle", ...celebrationFor(characterId).frames];
  const promise = Promise.all(
    frames.map(
      (frame) =>
        new Promise((resolve) => {
          const image = new Image();
          image.addEventListener("load", resolve, { once: true });
          image.addEventListener("error", resolve, { once: true });
          image.src = `/avatars/kenney/${characterId}-${frame}.png`;
        })
    )
  );

  preloads.set(characterId, promise);
  return promise;
}