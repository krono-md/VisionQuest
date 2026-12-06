import { celebrationFor, celebrationIndexAt, RUN_FRAMES } from "@/lib/avatar-frames";

const SPRITE_PATH = "/avatars/kenney";
const images = new Map();

function imageFor(characterId, frame) {
  const key = `${characterId}-${frame}`;
  let image = images.get(key);

  if (!image) {
    if (typeof Image === "undefined") return null;
    image = new Image();
    image.decoding = "async";
    image.src = `${SPRITE_PATH}/${key}.png`;
    images.set(key, image);
  }

  return image;
}

export function preloadRunnerSprites(characterId) {
  const frames = [...new Set(["idle", ...RUN_FRAMES, ...celebrationFor(characterId).frames])];

  return Promise.all(
    frames.map((frame) => {
      const image = imageFor(characterId, frame);
      if (!image || image.complete) return Promise.resolve();

      return new Promise((resolve) => {
        image.addEventListener("load", resolve, { once: true });
        image.addEventListener("error", resolve, { once: true });
      });
    })
  );
}

export function drawRunnerSprite(
  ctx,
  { characterId, mode = "run", cycle = 0, celebrateT = 0, x = 0, y = 0, height = 150 }
) {
  let frame = "idle";

  if (mode === "celebrate") {
    frame = celebrationFor(characterId).frames[celebrationIndexAt(characterId, celebrateT * 1000)];
  } else if (mode === "run") {
    const progress = ((cycle % 1) + 1) % 1;
    frame = RUN_FRAMES[Math.min(Math.floor(progress * RUN_FRAMES.length), RUN_FRAMES.length - 1)];
  }

  const image = imageFor(characterId, frame);
  if (!image || !image.complete || !image.naturalWidth) return false;

  const width = height * (192 / 256);
  ctx.save();
  ctx.translate(x, y);
  ctx.drawImage(image, -width / 2, -height, width, height);
  ctx.restore();
  return true;
}