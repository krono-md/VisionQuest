// CraftPix freebies. Their licenses permit commercial use without attribution;
// see the LICENSE.txt files beside each backdrop.
const BACKDROPS = {
  // "Free Summer Pixel Art Backgrounds", scene 5. The 576px scene is mirrored
  // end-to-end so its single painted vista can loop without a seam.
  meadow: {
    sourceWidth: 576,
    sourceHeight: 324,
    // Anchor in the foreground wildflowers, leaving a strip of meadow below.
    sourceGroundY: 300,
    scaleFactor: 2.7,
    minScale: 0.45,
    maxScale: 1.15,
    pixelArt: true,
    mirror: true,
    // Average color along the bottom of the meadow layer.
    groundFill: "#54874D",
    layers: [
      { src: "/biomes/meadow/sky.png", parallax: 0.02 },
      { src: "/biomes/meadow/mountain.png", parallax: 0.18 },
      { src: "/biomes/meadow/ground.png", parallax: 1 },
      { src: "/biomes/meadow/flowers.png", parallax: 1 },
    ],
  },
  // "Free Nature Backgrounds Pixel Art", scene 4. The 576px scene is
  // mirrored end-to-end so its single painted vista can loop without a seam.
  pines: {
    sourceWidth: 576,
    sourceHeight: 324,
    // Anchor on the open grass shelf in front of the pine line.
    sourceGroundY: 300,
    scaleFactor: 2.7,
    minScale: 0.45,
    maxScale: 1.15,
    pixelArt: true,
    mirror: true,
    // Average color along the bottom of the forest floor.
    groundFill: "#2D4C3C",
    layers: [
      { src: "/biomes/pines/sky.png", parallax: 0.02 },
      { src: "/biomes/pines/cloud.png", parallax: 0.08 },
      { src: "/biomes/pines/forest.png", parallax: 1 },
      { src: "/biomes/pines/bushes.png", parallax: 1 },
    ],
  },
  // "Free Desert Scrolling 2D Game Backgrounds", scene 2.
  dunes: {
    sourceWidth: 1920,
    sourceHeight: 1080,
    // The brown soil path begins around y=1040. Anchor slightly below that
    // so boots and shadow settle into the soil, with the stone curb behind.
    sourceGroundY: 1065,
    layers: [
      { src: "/biomes/dunes/sky.png", parallax: 0.02 },
      { src: "/biomes/dunes/mesas.png", parallax: 0.12 },
      { src: "/biomes/dunes/hills.png", parallax: 0.24 },
      { src: "/biomes/dunes/scrub.png", parallax: 0.55 },
      { src: "/biomes/dunes/ground.png", parallax: 1 },
    ],
  },
  // "Free Winter Nature Pixel Game Backgrounds", scene 2. The 576px scene
  // is mirrored end-to-end so its single painted vista can loop without a seam.
  frost: {
    sourceWidth: 576,
    sourceHeight: 324,
    // Anchor on the frozen lake's foreground shelf, leaving ice detail below
    // the runner's feet before the fill begins.
    sourceGroundY: 300,
    scaleFactor: 2.7,
    minScale: 0.45,
    maxScale: 1.15,
    pixelArt: true,
    mirror: true,
    // Average color of the ice layer's bottom row, used below the artwork.
    groundFill: "#6db4e1",
    layers: [
      { src: "/biomes/frost/sky.png", parallax: 0.02 },
      { src: "/biomes/frost/birches.png", parallax: 0.22 },
      { src: "/biomes/frost/ice.png", parallax: 1 },
      { src: "/biomes/frost/tree.png", parallax: 1 },
    ],
  },
  // "Free Horizontal 2D Game Backgrounds", game background 3. A moonlit
  // ridge with a walkable foreground shelf and layered pine silhouettes.
  night: {
    sourceWidth: 1920,
    sourceHeight: 1080,
    // Anchor on the broad foreground ridge, below the distant tree line.
    sourceGroundY: 960,
    // Average color along the bottom of the foreground ridge.
    groundFill: "#101428",
    layers: [
      { src: "/biomes/night/sky.png", parallax: 0.02 },
      { src: "/biomes/night/clouds_1.png", parallax: 0.05 },
      { src: "/biomes/night/clouds_2.png", parallax: 0.08 },
      { src: "/biomes/night/rocks.png", parallax: 0.14 },
      { src: "/biomes/night/ground_1.png", parallax: 0.22 },
      { src: "/biomes/night/ground_2.png", parallax: 0.45 },
      { src: "/biomes/night/ground_3.png", parallax: 1 },
      { src: "/biomes/night/plant.png", parallax: 1 },
    ],
  },
};

const imageCache = new Map();
const preloadPromises = new Map();

function loadImage(src) {
  if (imageCache.has(src)) return imageCache.get(src);
  const image = new Image();
  image.decoding = "async";
  const ready = new Promise((resolve) => {
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
  });
  image.src = src;
  const entry = { image, ready };
  imageCache.set(src, entry);
  return entry;
}

export function preloadBiomeBackdrop(id) {
  const backdrop = BACKDROPS[id];
  if (!backdrop || typeof Image === "undefined") return Promise.resolve();
  if (preloadPromises.has(id)) return preloadPromises.get(id);
  const promise = Promise.all(
    backdrop.layers.map((layer) => loadImage(layer.src).ready)
  );
  preloadPromises.set(id, promise);
  return promise;
}

export function preloadBiomeBackdrops() {
  return Promise.all(Object.keys(BACKDROPS).map((id) => preloadBiomeBackdrop(id)));
}

export function drawBiomeBackdrop(ctx, { id, alpha = 1, scale = 0.3, cam, view, colors }) {
  const backdrop = BACKDROPS[id];
  if (!backdrop || alpha <= 0.001) return false;

  const layers = backdrop.layers.map((layer) => ({
    ...layer,
    image: imageCache.get(layer.src)?.image,
  }));
  if (layers.some((layer) => !layer.image?.complete || !layer.image.naturalWidth)) {
    return false;
  }

  const rawScale = scale * (backdrop.scaleFactor ?? 1);
  const safeScale = Math.min(
    backdrop.maxScale ?? 0.55,
    Math.max(backdrop.minScale ?? 0.16, rawScale)
  );
  const tileW = backdrop.sourceWidth * safeScale;
  const tileH = backdrop.sourceHeight * safeScale;
  const tileSpan = backdrop.mirror ? tileW * 2 : tileW;
  const top = -backdrop.sourceGroundY * safeScale;
  const bottom = top + tileH;
  const fillTop = cam.y - view.hh - 600;
  const fillBottom = cam.y + view.hh + 600;

  ctx.save();
  ctx.globalAlpha = alpha;

  const sky = ctx.createLinearGradient(0, top, 0, bottom);
  sky.addColorStop(0, colors.skyTop);
  sky.addColorStop(0.66, colors.skyMid);
  sky.addColorStop(1, colors.skyHorizon);
  ctx.fillStyle = sky;
  ctx.fillRect(cam.x - view.hw, fillTop, view.hw * 2, bottom - fillTop);

  ctx.fillStyle = backdrop.groundFill ?? colors.groundBottom;
  ctx.fillRect(cam.x - view.hw, bottom, view.hw * 2, fillBottom - bottom);

  ctx.imageSmoothingEnabled = !backdrop.pixelArt;
  if (!backdrop.pixelArt && "imageSmoothingQuality" in ctx) {
    ctx.imageSmoothingQuality = "high";
  }

  for (const layer of layers) {
    ctx.save();
    ctx.translate(cam.x * (1 - layer.parallax), 0);
    const left = cam.x * layer.parallax - view.hw;
    const right = cam.x * layer.parallax + view.hw;
    const first = Math.floor(left / tileSpan) - 1;
    const last = Math.ceil(right / tileSpan) + 1;
    for (let tile = first; tile <= last; tile += 1) {
      const x = tile * tileSpan;
      ctx.drawImage(layer.image, x, top, tileW, tileH);
      if (backdrop.mirror) {
        ctx.save();
        ctx.translate(x + tileW * 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(layer.image, 0, top, tileW, tileH);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  ctx.restore();
  return true;
}

export function hasBiomeBackdrop(id) {
  return Boolean(id && BACKDROPS[id]);
}