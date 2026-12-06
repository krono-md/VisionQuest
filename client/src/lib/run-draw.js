
import {
  clamp,
  easeInOutQuart,
  mulberry32,
} from "./journey-cinema.js";
import { meadowTheme, withAlpha } from "./biomes.js";
import { drawRunnerSprite } from "./runner-sprites.js";
import { drawBiomeBackdrop } from "./biome-backdrop.js";

const SCENE_SEED = 1337;
const BLADE_TILE = 640;
const CLOUD_TILE = 2100;

const PARALLAX = {
  sky: 0.025,
  clouds: 0.07,
  hillsFar: 0.12,
  hillsNear: 0.2,
  grassFar: 0.55,
  grassMid: 0.82,
  ground: 1,
  grassNear: 1.12,
  grassLens: 1.32,
  pollen: 1.26,
  valley: 0.16,
};

const BLADE_LAYERS = [
  {
    key: "far",
    parallax: PARALLAX.grassFar,
    rootY: -74,
    minH: 16,
    maxH: 34,
    minW: 2.4,
    maxW: 4.2,
    count: 150,
    sway: 1.6,
  },
  {
    key: "mid",
    parallax: PARALLAX.grassMid,
    rootY: -32,
    minH: 30,
    maxH: 62,
    minW: 3,
    maxW: 5.4,
    count: 165,
    sway: 2.6,
  },
  {
    key: "near",
    parallax: PARALLAX.grassNear,
    rootY: 24,
    minH: 52,
    maxH: 104,
    minW: 4,
    maxW: 7.4,
    count: 130,
    sway: 4.2,
  },
  {
    key: "lens",
    parallax: PARALLAX.grassLens,
    rootY: 32,
    minH: 130,
    maxH: 285,
    minW: 7,
    maxW: 15,
    count: 30,
    sway: 8,
  },
];

const CHARACTERS = {
  pebble: {
    head: [
      { type: "circle", cx: 80, cy: 42, r: 16 },
      { type: "path", d: "M62 43C56 35 58 24 66 19L62 10 72 16 75 7 82 15 90 8 91 19 100 15 97 28C102 33 101 42 97 47L92 36 89 45 82 34 78 44 73 32 68 43Z" },
    ],
    accent: { type: "circle", cx: 95, cy: 45, r: 2.4 },
    torso: [
      { type: "path", d: "M51 71C51 60 58 53 68 53L88 53C97 53 100 60 99 71L97 94C96 103 89 106 80 106L62 106C54 106 51 100 51 93Z" },
      { type: "path", d: "M61 58C60 49 68 45 78 49 87 44 96 48 96 57 88 54 72 54 61 58Z" },
    ],
    torsoAccent: [
      { type: "path", d: "M73 59 71 68", stroke: true, width: 1.5 },
      { type: "path", d: "M82 59 83 67", stroke: true, width: 1.5 },
    ],
    hip: [71, 101], shoulder: [80, 63],
    thigh: 15, shin: 14, legWidth: 15.5, armWidth: 11, backFoot: 11, frontFoot: 13,
    armUpper: 15, armLower: 13,
  },
  wedge: {
    head: [
      { type: "path", d: "M62 47 64 29 74 17 84 24 92 13 97 26 106 35 98 44 101 53 89 50 83 56 76 49 68 54Z" },
      { type: "path", d: "M93 25 107 38 101 51 92 43Z" },
    ],
    accent: { type: "circle", cx: 94, cy: 45, r: 2.3 },
    torso: [
      { type: "path", d: "M53 66 57 54 72 51 91 55 98 65 93 81 96 92 82 97 75 92 61 97 55 87Z" },
      { type: "path", d: "M55 80 46 101 58 112 64 96Z" },
    ],
    torsoAccent: [{ type: "path", d: "M65 59 73 69", stroke: true, width: 2 }],
    hip: [70, 100], shoulder: [79, 62],
    thigh: 17, shin: 15, legWidth: 12.5, armWidth: 9.5, backFoot: 11, frontFoot: 14,
    armUpper: 16, armLower: 14,
  },
  pillar: {
    head: [
      { type: "ellipse", cx: 78, cy: 39, rx: 13.5, ry: 17 },
      { type: "path", d: "M64 39C61 26 68 18 79 18 89 18 95 25 94 36L88 30 85 39 80 31 75 40 71 34Z" },
      { type: "path", d: "M86 22C90 10 101 7 107 13 113 19 110 30 103 37L103 28 97 42 96 32 91 47 92 28 87 39Z" },
    ],
    accent: { type: "rrect", x: 85, y: 18, w: 6, h: 8, r: 2.5, rot: 16 },
    torso: [{ type: "path", d: "M62 64C61 55 66 51 74 51L86 51C92 51 95 57 94 65L91 91 98 118 83 113 80 99 76 116 60 120 63 91Z" }],
    torsoAccent: [{ type: "path", d: "M79 58 78 112", stroke: true, width: 1.7 }],
    hip: [70, 101], shoulder: [77, 61],
    thigh: 17, shin: 15, legWidth: 12, armWidth: 9, backFoot: 11, frontFoot: 13,
    armUpper: 16, armLower: 14,
  },
  scout: {
    head: [
      { type: "circle", cx: 81, cy: 42, r: 14.5 },
      { type: "path", d: "M66 43C63 31 70 24 80 24 91 24 97 31 94 42L88 36 86 43 80 35 75 44 71 37 68 45Z" },
      { type: "path", d: "M68 27 55 15 65 30Z" },
      { type: "path", d: "M72 22 68 10 79 22Z" },
    ],
    accent: [
      { type: "path", d: "M67 34Q81 29 95 34", stroke: true, width: 4.2 },
      { type: "circle", cx: 88, cy: 34, r: 4.2, stroke: true, width: 1.8 },
    ],
    torso: [
      { type: "path", d: "M63 59C55 54 49 47 41 41L36 32 47 36 52 43C58 49 62 52 68 55Z" },
      { type: "path", d: "M64 63C55 66 50 75 43 85L37 82 44 68 52 60 63 57Z" },
      { type: "path", d: "M65 55C72 52 84 52 91 56L89 64C81 60 73 60 64 63Z" },
      { type: "path", d: "M57 64C58 55 64 51 73 51L87 51C93 52 96 58 94 65L91 84C90 91 85 94 78 94L66 94C60 93 57 88 58 80Z" },
    ],
    torsoAccent: [{ type: "path", d: "M78 57 75 67", stroke: true, width: 1.8 }],
    hip: [71, 99], shoulder: [79, 61],
    thigh: 16, shin: 15, legWidth: 11.5, armWidth: 9, backFoot: 10, frontFoot: 13,
    armUpper: 15.5, armLower: 13.5,
  },
  stack: {
    head: [
      { type: "circle", cx: 79, cy: 43, r: 15 },
      { type: "path", d: "M63 40C55 36 54 26 61 22 58 13 67 7 74 12 78 4 88 5 91 13 100 10 106 18 102 26 109 33 104 43 96 44 100 51 94 56 87 51 84 58 76 57 73 51 66 56 60 50 63 44Z" },
    ],
    accent: { type: "circle", cx: 95, cy: 47, r: 3.6, stroke: true, width: 1.7 },
    torso: [
      { type: "path", d: "M46 74C46 60 56 51 70 51L86 51C99 51 106 60 105 74L102 95C101 104 94 108 84 108L66 108C56 108 47 104 46 95Z" },
      { type: "path", d: "M66 55 58 66 72 64Z" },
      { type: "path", d: "M89 55 98 65 85 64Z" },
    ],
    torsoAccent: [{ type: "path", d: "M78 58 77 92", stroke: true, width: 1.6 }],
    hip: [68, 104], shoulder: [85, 65],
    thigh: 13, shin: 12, legWidth: 15, armWidth: 10, backFoot: 10, frontFoot: 12,
    armUpper: 14, armLower: 12,
  },
  totem: {
    head: [
      { type: "path", d: "M64 24C64 18 69 15 76 15L91 15C97 15 100 19 100 26L98 40C97 49 89 53 81 53 71 53 64 47 63 38Z" },
      { type: "path", d: "M76 17 71 3 81 1 92 15Z" },
    ],
    accent: { type: "rrect", x: 68, y: 27, w: 27, h: 6.5, r: 3.25, rot: -2 },
    torso: [
      { type: "path", d: "M50 66C51 56 60 51 72 51L89 51C98 52 102 59 101 69L97 91 106 119 88 113 80 101 70 115 52 120 54 93Z" },
      { type: "path", d: "M68 55 58 50 62 66 72 61Z" },
      { type: "path", d: "M89 55 100 50 99 66 89 61Z" },
    ],
    torsoAccent: [
      { type: "path", d: "M61 88 96 88", stroke: true, width: 3.2 },
      { type: "circle", cx: 79, cy: 88, r: 3.4 },
    ],
    hip: [68, 101], shoulder: [83, 62],
    thigh: 15, shin: 14, legWidth: 17, armWidth: 11.5, backFoot: 12, frontFoot: 15,
    armUpper: 15.5, armLower: 13.5,
  },
};

const GROUND_Y = 133;
const CENTER_X = 60;

function buildCloud(random) {
  const puffs = [];
  const count = 4 + Math.floor(random() * 4);
  for (let i = 0; i < count; i += 1) {
    puffs.push({
      dx: (i - count / 2) * (26 + random() * 30),
      dy: -random() * 18,
      r: 26 + random() * 34,
    });
  }
  return { puffs, flat: 14 + random() * 10 };
}

function buildBlades(random, layer, counts) {
  const blades = [];
  for (let i = 0; i < counts; i += 1) {
    blades.push({
      x: random() * BLADE_TILE,
      h: layer.minH + random() * (layer.maxH - layer.minH),
      w: layer.minW + random() * (layer.maxW - layer.minW),
      bend: (random() - 0.5) * 30,
      phase: random() * Math.PI * 2,
      highlight: random() < 0.32,
      lean: (random() - 0.5) * 0.35,
    });
  }
  return blades;
}

export function buildScene(variant = "cutscene") {
  const random = mulberry32(SCENE_SEED);
  const card = variant === "card";
  const scale = card ? 0.62 : 1;

  const clouds = [];
  for (let i = 0; i < (card ? 4 : 7); i += 1) {
    clouds.push({
      x: random() * CLOUD_TILE,
      y: -260 - random() * 880,
      scale: 0.7 + random() * 1.15,
      alpha: 0.5 + random() * 0.45,
      cloud: buildCloud(random),
    });
  }

  const ridge = (base, amp, freqs) => ({
    base,
    waves: freqs.map((f) => ({ f, a: amp * (0.4 + random() * 0.8), p: random() * Math.PI * 2 })),
    drift: 0.4 + random() * 0.8,
  });

  const hills = {
    far: ridge(-132, 15, [0.0021, 0.0034, 0.0052]),
    near: ridge(-104, 20, [0.0016, 0.0029, 0.0047]),
  };

  const blades = {};
  for (const layer of BLADE_LAYERS) {
    blades[layer.key] = buildBlades(random, layer, Math.round(layer.count * scale));
  }

  const dust = Array.from({ length: 7 }, () => ({
    dx: 4 + random() * 44,
    dy: -random() * 8,
    r: 3.4 + random() * 5,
    phase: random(),
  }));

  const pollen = Array.from({ length: card ? 10 : 22 }, () => ({
    x: random() * BLADE_TILE,
    y: -220 + random() * 300,
    r: 1.1 + random() * 2.2,
    phase: random() * Math.PI * 2,
    drift: 8 + random() * 20,
  }));

  const streaks = Array.from({ length: card ? 8 : 16 }, () => ({
    y: random(),
    len: 0.25 + random() * 0.5,
    speed: 0.5 + random() * 1.1,
    alpha: 0.22 + random() * 0.33,
    tilt: (random() - 0.5) * 0.06,
  }));

  const sparks = Array.from({ length: 15 }, (_, i) => ({
    angle: (i / 15) * Math.PI * 2 + random() * 0.5,
    dist: 46 + random() * 120,
    size: 1.6 + random() * 2.6,
    delay: random() * 0.22,
  }));

  const stars = Array.from({ length: card ? 24 : 52 }, () => ({
    x: random() * CLOUD_TILE,
    y: -240 + random() * 170,
    r: 0.6 + random() * 1.5,
    phase: random() * Math.PI * 2,
  }));

  const flowers = {
    far: Array.from({ length: card ? 26 : 52 }, () => ({
      x: random() * BLADE_TILE,
      y: -58 + random() * 24,
      h: 8 + random() * 9,
      r: 2 + random() * 2,
      color: Math.floor(random() * 4),
      phase: random() * Math.PI * 2,
    })),
    near: Array.from({ length: card ? 16 : 32 }, () => ({
      x: random() * BLADE_TILE,
      y: 30 + random() * 14,
      h: 8 + random() * 8,
      r: 2.6 + random() * 2.6,
      color: Math.floor(random() * 4),
      phase: random() * Math.PI * 2,
    })),
  };

  const rocks = Array.from({ length: card ? 7 : 13 }, () => ({
    x: random() * BLADE_TILE,
    y: random() < 0.5 ? -26 - random() * 8 : 21 + random() * 9,
    w: 8 + random() * 18,
    h: 5 + random() * 9,
    seed: 1 + Math.floor(random() * 900),
  }));

  const treeClumps = (count) =>
    Array.from({ length: count }, () => ({
      x: random() * BLADE_TILE,
      s: 0.7 + random() * 0.7,
      blobs: Array.from({ length: 2 + Math.floor(random() * 3) }, () => ({
        dx: (random() - 0.5) * 44,
        r: 12 + random() * 14,
      })),
    }));
  const trees = { far: treeClumps(card ? 3 : 5), near: treeClumps(card ? 2 : 4) };

  const props = Array.from({ length: card ? 14 : 26 }, () => ({
    x: random() * BLADE_TILE,
    y: -54 + random() * 22,
    size: 16 + random() * 26,
    phase: random() * Math.PI * 2,
    hash: random(),
  }));

  const birds = Array.from({ length: card ? 4 : 8 }, () => ({
    x: random() * CLOUD_TILE,
    y: -330 + random() * 150,
    s: 0.6 + random() * 0.8,
    phase: random() * Math.PI * 2,
    speed: 6 + random() * 10,
    hash: random(),
  }));

  const butterflies = Array.from({ length: card ? 4 : 8 }, () => ({
    x: random() * BLADE_TILE,
    y: 12 + random() * 26,
    s: 0.8 + random() * 0.7,
    phase: random() * Math.PI * 2,
    hash: random(),
  }));

  return {
    clouds,
    hills,
    blades,
    dust,
    pollen,
    streaks,
    sparks,
    stars,
    flowers,
    rocks,
    trees,
    props,
    birds,
    butterflies,
    card,
  };
}

const densityAlpha = (hash, density) => clamp((density + 0.18 - hash) / 0.18, 0, 1);

function withParallax(ctx, cam, factor, fn) {
  ctx.save();
  ctx.translate(cam.x * (1 - factor), 0);
  fn();
  ctx.restore();
}

function ridgeY(ridge, x) {
  let y = ridge.base;
  for (const wave of ridge.waves) {
    y += wave.a * Math.sin(x * wave.f * Math.PI * 2 + wave.p);
  }
  return y;
}

function drawHills(ctx, ridge, color, cam, view, factor) {
  const left = cam.x * factor - view.hw;
  const right = cam.x * factor + view.hw;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(left, -40);
  for (let x = left; x <= right + 40; x += 36) {
    ctx.lineTo(x, ridgeY(ridge, x));
  }
  ctx.lineTo(right + 40, -40);
  ctx.closePath();
  ctx.fill();
}

function drawClouds(ctx, scene, time, cam, view, C) {
  const drift = time * 5;
  const left = cam.x * PARALLAX.clouds - view.hw - 200;
  const right = cam.x * PARALLAX.clouds + view.hw + 200;
  const tile0 = Math.floor(left / CLOUD_TILE);
  const tile1 = Math.ceil(right / CLOUD_TILE);

  for (let tile = tile0; tile <= tile1; tile += 1) {
    for (const cloud of scene.clouds) {
      const x = tile * CLOUD_TILE + cloud.x + drift;
      if (x < left - 260 || x > right + 260) continue;
      ctx.save();
      ctx.translate(x, cloud.y);
      ctx.scale(cloud.scale, cloud.scale);
      ctx.globalAlpha = cloud.alpha;
      ctx.fillStyle = C.cloud;
      for (const puff of cloud.cloud.puffs) {
        ctx.beginPath();
        ctx.ellipse(puff.dx, puff.dy, puff.r, puff.r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = C.cloudShade;
      ctx.globalAlpha = cloud.alpha * 0.4;
      ctx.beginPath();
      ctx.ellipse(0, cloud.cloud.flat * 0.4, 88, cloud.cloud.flat, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

function drawBladeLayer(ctx, layer, blades, time, cam, view, lensBoost, colors, glow) {
  const scroll = cam.x * layer.parallax;
  const left = scroll - view.hw - 30;
  const right = scroll + view.hw + 30;
  const tile0 = Math.floor(left / BLADE_TILE);
  const tile1 = Math.ceil(right / BLADE_TILE);
  const windTime = time * (1.35 + layer.sway * 0.06);

  const bladeGeom = (blade, x, h) => {
    const sway =
      Math.sin(windTime + blade.phase + x * 0.012) * (layer.sway + h * 0.045) +
      layer.sway * 0.6;
    return { sway, tipX: x + blade.bend + sway, tipY: layer.rootY - h };
  };

  const buildPath = (highlightOnly) => {
    ctx.beginPath();
    for (let tile = tile0; tile <= tile1; tile += 1) {
      const baseX = tile * BLADE_TILE;
      for (const blade of blades) {
        if (blade.highlight !== highlightOnly) continue;
        const x = baseX + blade.x;
        if (x < left || x > right) continue;
        const h = blade.h * lensBoost;
        const { sway, tipX, tipY } = bladeGeom(blade, x, h);
        ctx.moveTo(x - blade.w * 0.5, layer.rootY);
        ctx.quadraticCurveTo(
          x + blade.bend * 0.3 + sway * 0.3,
          layer.rootY - h * 0.55,
          tipX,
          tipY
        );
        ctx.lineTo(tipX + blade.w * 0.55 + blade.lean * 3, tipY + h * 0.08);
        ctx.quadraticCurveTo(
          x + blade.bend * 0.35 + sway * 0.3 + blade.w,
          layer.rootY - h * 0.5,
          x + blade.w * 0.5,
          layer.rootY
        );
      }
    }
  };

  ctx.fillStyle = colors.base;
  buildPath(false);
  ctx.fill();
  ctx.fillStyle = colors.highlight;
  buildPath(true);
  ctx.fill();

  if (glow > 0.01) {
    ctx.fillStyle = colors.tipGlow;
    for (let tile = tile0; tile <= tile1; tile += 1) {
      const baseX = tile * BLADE_TILE;
      for (const blade of blades) {
        if ((blade.phase * 3.7) % 1 >= 0.3) continue;
        const x = baseX + blade.x;
        if (x < left || x > right) continue;
        const h = blade.h * lensBoost;
        const { tipX, tipY } = bladeGeom(blade, x, h);
        ctx.globalAlpha = glow * (0.4 + 0.3 * Math.sin(time * 1.8 + blade.phase * 5));
        ctx.beginPath();
        ctx.arc(tipX, tipY, 1.4 + h * 0.012, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}

function drawPlant(ctx, shape, x, y, s, P, sway) {
  if (shape === "conifer") {
    const h = 30 * s;
    ctx.fillStyle = P.dark;
    ctx.fillRect(x - 1.6 * s + sway * 0.3, y - h * 0.3, 3.2 * s, h * 0.32);
    ctx.fillStyle = P.main;
    for (let i = 0; i < 3; i += 1) {
      const w = (22 - i * 5.4) * s;
      const y0 = y - h * (0.3 + i * 0.24);
      const sx = x + sway * (0.3 + i * 0.2);
      ctx.beginPath();
      ctx.moveTo(sx - w / 2, y0);
      ctx.lineTo(sx + w / 2, y0);
      ctx.lineTo(x + sway * (0.5 + i * 0.25), y0 - h * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = P.light;
    const w2 = 11 * s;
    ctx.beginPath();
    ctx.moveTo(x - w2 / 2 + sway, y - h * 0.78);
    ctx.lineTo(x + sway, y - h * 1.02);
    ctx.lineTo(x + w2 / 2 + sway, y - h * 0.78);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (shape === "cacti") {
    const h = 26 * s;
    ctx.fillStyle = P.dark;
    ctx.fillRect(x - 7 * s, y - 1.5 * s, 14 * s, 3 * s);
    capsule(ctx, x, y, x, y - h, 8 * s, P.main);
    capsule(ctx, x - 6.5 * s, y - h * 0.42, x - 6.5 * s, y - h * 0.66, 5 * s, P.main);
    capsule(ctx, x - 6.5 * s, y - h * 0.42, x - 2 * s, y - h * 0.42, 5 * s, P.main);
    capsule(ctx, x + 6.5 * s, y - h * 0.5, x + 6.5 * s, y - h * 0.72, 5 * s, P.main);
    capsule(ctx, x + 2 * s, y - h * 0.5, x + 6.5 * s, y - h * 0.5, 5 * s, P.main);
    capsule(ctx, x - 2.2 * s, y - h * 0.88, x - 2.2 * s, y - h * 0.3, 2 * s, P.light);
    return;
  }
  if (shape === "birch") {
    const h = 24 * s;
    capsule(ctx, x, y, x - 1.5 * s, y - h, 3.4 * s, P.main);
    ctx.fillStyle = P.accent;
    for (let i = 0; i < 3; i += 1) {
      ctx.fillRect(x - 2.6 * s, y - h * (0.3 + i * 0.22), 4.2 * s, 1.2 * s);
    }
    ctx.fillStyle = P.light;
    ctx.beginPath();
    ctx.ellipse(x - 1.5 * s + sway, y - h - 3 * s, 5.5 * s, 3.8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = P.main;
  ctx.beginPath();
  ctx.ellipse(x + sway, y - 9 * s, 9 * s, 8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawProps(ctx, props, P, time, cam, view, parallax) {
  if (P.density <= 0.01 || P.shape === "none") return;
  const scroll = cam.x * parallax;
  const left = scroll - view.hw - 40;
  const right = scroll + view.hw + 40;
  const tile0 = Math.floor(left / BLADE_TILE);
  const tile1 = Math.ceil(right / BLADE_TILE);
  for (let tile = tile0; tile <= tile1; tile += 1) {
    for (const prop of props) {
      const x = tile * BLADE_TILE + prop.x;
      if (x < left || x > right) continue;
      const alpha = densityAlpha(prop.hash, P.density);
      if (alpha <= 0.01) continue;
      const sway = Math.sin(time * 0.9 + prop.phase) * 1.2;
      ctx.globalAlpha = alpha;
      drawPlant(
        ctx,
        P.shape,
        x + sway * 0.4,
        prop.y,
        prop.size / 26,
        { main: P.main, light: P.light, dark: P.accent },
        sway
      );
      ctx.globalAlpha = 1;
    }
  }
}

function drawBirds(ctx, birds, B, time, cam, view) {
  if (B.density <= 0.01) return;
  const scroll = cam.x * PARALLAX.clouds;
  const left = scroll - view.hw - 120;
  const right = scroll + view.hw + 120;
  const tile0 = Math.floor(left / CLOUD_TILE);
  const tile1 = Math.ceil(right / CLOUD_TILE);
  for (let tile = tile0; tile <= tile1; tile += 1) {
    for (const bird of birds) {
      const x = tile * CLOUD_TILE + bird.x + time * bird.speed;
      if (x < left || x > right) continue;
      const alpha = densityAlpha(bird.hash, B.density);
      if (alpha <= 0.01) continue;
      const y = bird.y + Math.sin(time * 0.5 + bird.phase) * 12;
      const flap = Math.sin(time * 4.2 + bird.phase);
      const s = bird.s;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = B.color;
      ctx.lineWidth = 1.5 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x - 7 * s, y + flap * 4 * s);
      ctx.quadraticCurveTo(x - 3.4 * s, y - 2.4 * s, x, y);
      ctx.quadraticCurveTo(x + 3.4 * s, y - 2.4 * s, x + 7 * s, y + flap * 4 * s);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

function drawButterflies(ctx, butterflies, B, time, cam, view, parallax) {
  if (B.density <= 0.01) return;
  const scroll = cam.x * parallax;
  const left = scroll - view.hw - 80;
  const right = scroll + view.hw + 80;
  const tile0 = Math.floor(left / BLADE_TILE);
  const tile1 = Math.ceil(right / BLADE_TILE);
  for (let tile = tile0; tile <= tile1; tile += 1) {
    for (const b of butterflies) {
      const x = tile * BLADE_TILE + b.x + Math.sin(time * 0.35 + b.phase) * 26;
      if (x < left || x > right) continue;
      const alpha = densityAlpha(b.hash, B.density);
      if (alpha <= 0.01) continue;
      const y = b.y + Math.sin(time * 1.1 + b.phase * 1.7) * 7;
      const flap = 0.35 + 0.65 * Math.abs(Math.sin(time * 6 + b.phase));
      const s = b.s;
      ctx.globalAlpha = alpha;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(time * 0.8 + b.phase) * 0.3);
      ctx.fillStyle = B.colorA;
      ctx.beginPath();
      ctx.ellipse(-2.6 * s * flap, -1.2 * s, 3.2 * s * flap, 4.4 * s, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = B.colorB;
      ctx.beginPath();
      ctx.ellipse(2.6 * s * flap, -1.2 * s, 3.2 * s * flap, 4.4 * s, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = B.colorA;
      ctx.beginPath();
      ctx.ellipse(0, 0.6 * s, 1.2 * s, 3 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  }
}

function drawValley(ctx, V, time, cam, view) {
  if (V.density <= 0.01) return;
  const scroll = cam.x * PARALLAX.valley;
  const left = scroll - view.hw - 320;
  const right = scroll + view.hw + 320;
  const w = right - left;
  ctx.globalAlpha = V.density;
  ctx.fillStyle = V.lake;
  ctx.fillRect(left, -112, w, 28);
  for (let i = 0; i < 7; i += 1) {
    const x = left + ((((i * 233 + time * 9) % w) + w) % w);
    const y = -106 + (i % 3) * 7;
    ctx.globalAlpha = (0.3 + 0.3 * Math.sin(time * 0.9 + i)) * V.density;
    ctx.fillStyle = V.shimmer;
    ctx.fillRect(x, y, 42 + (i % 4) * 18, 2);
  }
  ctx.globalAlpha = V.density;
  const grad = ctx.createLinearGradient(0, -150, 0, -30);
  grad.addColorStop(0, withAlpha(V.haze, 0));
  grad.addColorStop(0.55, V.haze);
  grad.addColorStop(1, withAlpha(V.haze, 0));
  ctx.fillStyle = grad;
  ctx.fillRect(left, -150, w, 120);
  ctx.globalAlpha = 1;
}

function drawFlowers(ctx, flowers, F, time, cam, view, parallax) {
  const scroll = cam.x * parallax;
  const left = scroll - view.hw - 30;
  const right = scroll + view.hw + 30;
  const tile0 = Math.floor(left / BLADE_TILE);
  const tile1 = Math.ceil(right / BLADE_TILE);
  for (let tile = tile0; tile <= tile1; tile += 1) {
    for (const f of flowers) {
      const x = tile * BLADE_TILE + f.x;
      if (x < left || x > right) continue;
      const alpha = densityAlpha((f.phase / (Math.PI * 2)) % 1, F.density);
      if (alpha <= 0.01) continue;
      const sway = Math.sin(time * 1.1 + f.phase) * 1.6;
      const bloomX = x + sway;
      const bloomY = f.y - f.h;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = F.stem;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, f.y);
      ctx.quadraticCurveTo(x + sway * 0.4, f.y - f.h * 0.55, bloomX, bloomY);
      ctx.stroke();
      const bloom = [F.bloomA, F.bloomB, F.bloomC, F.bloomD][f.color];
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(bloomX, bloomY, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = F.center;
      ctx.beginPath();
      ctx.arc(bloomX, bloomY, f.r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

function drawRocks(ctx, rocks, R, cam, view) {
  const scroll = cam.x * PARALLAX.ground;
  const left = scroll - view.hw - 40;
  const right = scroll + view.hw + 40;
  const tile0 = Math.floor(left / BLADE_TILE);
  const tile1 = Math.ceil(right / BLADE_TILE);
  for (let tile = tile0; tile <= tile1; tile += 1) {
    for (const rock of rocks) {
      const x = tile * BLADE_TILE + rock.x;
      if (x < left || x > right) continue;
      const alpha = densityAlpha((rock.seed * 0.613) % 1, R.density);
      if (alpha <= 0.01) continue;
      ctx.globalAlpha = alpha;
      const { y, w, h, seed } = rock;
      ctx.fillStyle = R.shade;
      ctx.beginPath();
      ctx.ellipse(x, y + h * 0.34, w * 0.56, h * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      const blob = (cx, cy, rx, ry, fill) => {
        const n = 8;
        ctx.fillStyle = fill;
        ctx.beginPath();
        for (let i = 0; i < n; i += 1) {
          const a = (i / n) * Math.PI * 2;
          const j = 0.82 + 0.2 * Math.abs(Math.sin(seed * (i + 2) * 1.37));
          const px = cx + Math.cos(a) * rx * j;
          const py = cy + Math.sin(a) * ry * j;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      };
      blob(x, y, w * 0.5, h * 0.5, R.base);
      blob(x - w * 0.1, y - h * 0.16, w * 0.3, h * 0.28, R.light);
      ctx.globalAlpha = 1;
    }
  }
}

function drawTreeClumps(ctx, clumps, ridge, T, cam, view, factor) {
  const left = cam.x * factor - view.hw - 200;
  const right = cam.x * factor + view.hw + 200;
  const tile0 = Math.floor(left / BLADE_TILE);
  const tile1 = Math.ceil(right / BLADE_TILE);
  for (let tile = tile0; tile <= tile1; tile += 1) {
    for (const clump of clumps) {
      const x = tile * BLADE_TILE + clump.x;
      if (x < left || x > right) continue;
      const alpha = densityAlpha((clump.x * 0.0137 + clump.s * 0.41) % 1, T.density);
      if (alpha <= 0.01) continue;
      ctx.globalAlpha = alpha;
      const baseY = ridgeY(ridge, x);
      const s = clump.s;
      if (T.shape === "conifer") {
        for (const b of clump.blobs) {
          drawPlant(
            ctx,
            "conifer",
            x + b.dx * s,
            baseY,
            (b.r / 16) * s,
            { main: T.canopy, light: T.light, dark: T.trunk },
            0
          );
        }
        ctx.globalAlpha = 1;
        continue;
      }
      ctx.fillStyle = T.trunk;
      for (const b of clump.blobs) {
        ctx.beginPath();
        ctx.ellipse(x + b.dx * s, baseY - b.r * s * 0.9, b.r * s, b.r * s * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = T.canopy;
      for (const b of clump.blobs) {
        ctx.beginPath();
        ctx.ellipse(x + b.dx * s, baseY - b.r * s * 1.05, b.r * s * 0.94, b.r * s * 0.86, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = T.light;
      for (const b of clump.blobs) {
        ctx.beginPath();
        ctx.ellipse(
          x + b.dx * s - b.r * s * 0.24,
          baseY - b.r * s * 1.28,
          b.r * s * 0.5,
          b.r * s * 0.4,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
}

function drawGroundTexture(ctx, scene, cam, view, C) {
  const scroll = cam.x * PARALLAX.ground;
  const left = scroll - view.hw;
  const right = scroll + view.hw;
  const step = 46;
  const start = Math.floor(left / step) * step;
  ctx.strokeStyle = C.groundTexture;
  ctx.lineWidth = 2.4;
  for (let x = start; x < right; x += step) {
    const wobble = Math.sin(x * 0.013) * 12;
    ctx.beginPath();
    ctx.moveTo(x, -46 + wobble * 0.3);
    ctx.quadraticCurveTo(x + 22, -6 + wobble, x + 8, 60 + wobble * 1.6);
    ctx.stroke();
  }
}

const pathHalf = (x) => 16 + Math.sin(x * 0.011 + 1.2) * 2.4 + Math.sin(x * 0.032 + 2.04) * 1.1;
const pathTopY = (x) => -pathHalf(x);
const pathBottomY = (x) => pathHalf(x);

function drawPath(ctx, cam, view, C) {
  const scroll = cam.x * PARALLAX.ground;
  const left = scroll - view.hw - 80;
  const right = scroll + view.hw + 80;
  const top = pathTopY;
  const bottom = pathBottomY;

  ctx.fillStyle = C.pathBase;
  ctx.beginPath();
  ctx.moveTo(left, top(left));
  for (let x = left + 24; x <= right; x += 24) ctx.lineTo(x, top(x));
  for (let x = right; x >= left; x -= 24) ctx.lineTo(x, bottom(x));
  ctx.closePath();
  ctx.fill();

  const coreHalf = (x) => 7 + Math.sin(x * 0.013 + 0.6) * 1.6 + Math.sin(x * 0.036 + 1.02) * 0.8;
  const coreTop = (x) => -coreHalf(x);
  const coreBottom = (x) => coreHalf(x);
  ctx.fillStyle = C.pathCore;
  ctx.beginPath();
  ctx.moveTo(left, coreTop(left));
  for (let x = left + 24; x <= right; x += 24) ctx.lineTo(x, coreTop(x));
  for (let x = right; x >= left; x -= 24) ctx.lineTo(x, coreBottom(x));
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = C.pathEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, top(left));
  for (let x = left + 24; x <= right; x += 24) ctx.lineTo(x, top(x));
  ctx.stroke();

  ctx.fillStyle = C.pathPebble;
  for (let x = Math.floor(left / 130) * 130; x < right; x += 130) {
    const h1 = Math.abs(Math.sin(x * 12.9898) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(x * 78.233) * 12543.123) % 1;
    const px = x + h1 * 110;
    const py = top(px) + 5 + h2 * (bottom(px) - top(px) - 10);
    ctx.beginPath();
    ctx.ellipse(px, py, 1.8 + h2 * 3.2, 1.1 + h1 * 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

const PATH_CACHE = new WeakMap();

function cachedPath(shape) {
  let path = PATH_CACHE.get(shape);
  if (!path) {
    path = new Path2D(shape.d);
    PATH_CACHE.set(shape, path);
  }
  return path;
}

function drawShape(ctx, shape, fill) {
  if (Array.isArray(shape)) {
    for (const s of shape) drawShape(ctx, s, fill);
    return;
  }
  ctx.fillStyle = fill;
  if (shape.type === "circle") {
    ctx.beginPath();
    ctx.arc(shape.cx, shape.cy, shape.r, 0, Math.PI * 2);
    if (shape.stroke) {
      ctx.strokeStyle = fill;
      ctx.lineWidth = shape.width ?? 2;
      ctx.stroke();
    } else {
      ctx.fill();
    }
    return;
  }
  if (shape.type === "ellipse") {
    ctx.beginPath();
    ctx.ellipse(shape.cx, shape.cy, shape.rx, shape.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (shape.type === "path") {
    const path = cachedPath(shape);
    if (shape.stroke) {
      ctx.strokeStyle = fill;
      ctx.lineWidth = shape.width ?? 2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke(path);
    } else {
      ctx.fill(path);
    }
    return;
  }
  if (shape.type === "rrect") {
    ctx.save();
    ctx.translate(shape.x + shape.w / 2, shape.y + shape.h / 2);
    ctx.rotate(((shape.rot ?? 0) * Math.PI) / 180);
    const w = shape.w;
    const h = shape.h;
    const r = Math.min(shape.r ?? h / 2, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(-w / 2 + r, -h / 2);
    ctx.arcTo(w / 2, -h / 2, w / 2, h / 2, r);
    ctx.arcTo(w / 2, h / 2, -w / 2, h / 2, r);
    ctx.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r);
    ctx.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  const pts = shape.pts ?? [];
  const n = pts.length;
  if (!n) return;
  ctx.beginPath();
  for (let i = 0; i < n; i += 1) {
    const prev = pts[(i - 1 + n) % n];
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    const mx1 = (prev[0] + cur[0]) / 2;
    const my1 = (prev[1] + cur[1]) / 2;
    const mx2 = (cur[0] + next[0]) / 2;
    const my2 = (cur[1] + next[1]) / 2;
    if (i === 0) ctx.moveTo(mx1, my1);
    else ctx.lineTo(mx1, my1);
    ctx.quadraticCurveTo(cur[0], cur[1], mx2, my2);
  }
  ctx.closePath();
  ctx.fill();
}

function capsule(ctx, x1, y1, x2, y2, width, fill) {
  ctx.save();
  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawFoot(ctx, x, y, angle, len, width, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-angle);
  capsule(ctx, -width * 0.35, 2, len, 2.5, width, fill);
  ctx.restore();
}

function drawLeg(ctx, ch, hipX, hipY, leg, footLen, fill) {
  const kneeX = hipX + Math.sin(leg.thigh) * ch.thigh;
  const kneeY = hipY + Math.cos(leg.thigh) * ch.thigh;
  const shinAngle = leg.thigh - leg.knee;
  const ankleX = kneeX + Math.sin(shinAngle) * ch.shin;
  const ankleY = kneeY + Math.cos(shinAngle) * ch.shin;
  capsule(ctx, hipX, hipY, kneeX, kneeY, ch.legWidth, fill);
  capsule(ctx, kneeX, kneeY, ankleX, ankleY, ch.legWidth - 2.5, fill);
  drawFoot(ctx, ankleX, ankleY + 1, shinAngle + leg.foot, footLen, ch.legWidth - 3, fill);
}

function drawArm(ctx, ch, shoulderX, shoulderY, arm, fill) {
  const upper = ch.armUpper ?? 21;
  const lower = ch.armLower ?? 17;
  const upperAngle = arm.shoulder;
  const elbowX = shoulderX + Math.sin(upperAngle) * upper;
  const elbowY = shoulderY + Math.cos(upperAngle) * upper;
  const foreAngle = upperAngle + arm.elbow;
  const handX = elbowX + Math.sin(foreAngle) * lower;
  const handY = elbowY + Math.cos(foreAngle) * lower;
  capsule(ctx, shoulderX, shoulderY, elbowX, elbowY, ch.armWidth, fill);
  capsule(ctx, elbowX, elbowY, handX, handY, ch.armWidth - 1.5, fill);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(handX, handY, ch.armWidth * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

function drawRunnerBody(ctx, ch, pose, fill, accent = false, C = meadowTheme.colors) {
  const [hipX, hipY] = ch.hip;
  const [shoulderX, shoulderY] = ch.shoulder;

  drawLeg(ctx, ch, hipX - 6, hipY, pose.legs[1], ch.backFoot, fill);
  drawArm(ctx, ch, shoulderX - 7, shoulderY, pose.arms[1], fill);

  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(pose.lean);
  ctx.translate(-hipX, -hipY);
  drawShape(ctx, ch.torso, fill);
  if (accent && ch.torsoAccent) drawShape(ctx, ch.torsoAccent, C.rim);

  ctx.save();
  const headPivotY = shoulderY - 6;
  ctx.translate(shoulderX, headPivotY);
  ctx.rotate(pose.headTilt - pose.lean * 0.6);
  ctx.translate(-shoulderX, -headPivotY);
  drawShape(ctx, ch.head, fill);
  if (accent && ch.accent) drawShape(ctx, ch.accent, C.rim);
  ctx.restore();
  ctx.restore();

  drawArm(ctx, ch, shoulderX + 2, shoulderY, pose.arms[0], fill);
  drawLeg(ctx, ch, hipX + 5, hipY, pose.legs[0], ch.frontFoot, fill);
}

export function drawRunner(ctx, characterId, pose, bodyColor, runnerX = 0, C = meadowTheme.colors, height = 150, grade = null) {
  const ch = CHARACTERS[characterId] ?? CHARACTERS.pebble;
  ctx.save();
  if (grade) {
    ctx.filter = `brightness(${grade.brightness}) saturate(${grade.saturation})`;
    // A faint moonlit edge keeps the graded avatar from going flat against
    // the dark ridge.
    ctx.shadowColor = "rgba(145, 196, 255, 0.3)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = -2;
    ctx.shadowOffsetY = 2;
  }
  ctx.translate(runnerX - CENTER_X, -GROUND_Y + (pose.bobY ?? 0));

  const drewSprite = drawRunnerSprite(ctx, {
    characterId,
    mode: pose.mode,
    cycle: pose.cycle,
    celebrateT: pose.celebrateT,
    x: CENTER_X,
    y: GROUND_Y - 2,
    height,
  });

  if (!drewSprite) {
    ctx.save();
    ctx.translate(70, 72);
    ctx.scale(1.08, 1.08);
    ctx.translate(-70, -72);
    drawRunnerBody(ctx, ch, pose, C.rim, false, C);
    ctx.restore();
    drawRunnerBody(ctx, ch, pose, bodyColor, true, C);
  }

  ctx.restore();
}

function drawTrail(ctx, trail, color = "rgba(20,14,8,0.88)") {
  const { points } = trail;
  if (points.length < 2) return;
  ctx.fillStyle = color;
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const wa = 15 * (1 - i / points.length) + 3;
    const wb = 15 * (1 - (i + 1) / points.length) + 3;
    ctx.beginPath();
    ctx.moveTo(a.x + nx * wa * 0.5, a.y + ny * wa * 0.5);
    ctx.lineTo(b.x + nx * wb * 0.5, b.y + ny * wb * 0.5);
    ctx.lineTo(b.x - nx * wb * 0.5, b.y - ny * wb * 0.5);
    ctx.lineTo(a.x - nx * wa * 0.5, a.y - ny * wa * 0.5);
    ctx.closePath();
    ctx.fill();
  }
}

function drawDust(ctx, scene, runnerX, time, speed, C) {
  for (const puff of scene.dust) {
    const cycle = (time * (0.7 + speed * 1.6) + puff.phase) % 1;
    const x = runnerX - puff.dx - cycle * (26 + speed * 60);
    const y = -puff.dy - cycle * 12;
    ctx.globalAlpha = (1 - cycle) * (0.16 + speed * 0.22);
    ctx.fillStyle = C.dust;
    ctx.beginPath();
    ctx.ellipse(x, y, puff.r * (1 + cycle * 1.7), puff.r * 0.5 * (1 + cycle), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPollen(ctx, scene, time, cam, view, theme) {
  const P = theme.particle;
  const C = theme.colors;
  const scroll = cam.x * PARALLAX.pollen;
  const left = scroll - view.hw;
  const right = scroll + view.hw;
  const tile0 = Math.floor(left / BLADE_TILE);
  const tile1 = Math.ceil(right / BLADE_TILE);
  ctx.fillStyle = C.pollen;
  for (let tile = tile0; tile <= tile1; tile += 1) {
    for (const mote of scene.pollen) {
      const x = tile * BLADE_TILE + mote.x + time * mote.drift * P.drift;
      const span = 340;
      const top = -260;
      const yBase =
        P.fall > 0.01
          ? top + ((((mote.y - top + time * P.fall) % span) + span) % span)
          : mote.y;
      const y =
        yBase +
        Math.sin(time * 0.8 + mote.phase) * P.sway +
        (P.glow > 0.01 ? Math.sin(time * 0.37 + mote.phase * 2) * 10 * P.glow : 0);
      if (x < left || x > right) continue;
      const pulse = 0.5 + 0.5 * Math.sin(time + mote.phase);
      if (P.glow > 0.01) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, mote.r * 5);
        g.addColorStop(0, withAlpha(C.pollen, 0.4 * P.glow * (0.4 + 0.6 * pulse)));
        g.addColorStop(1, withAlpha(C.pollen, 0));
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, mote.r * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.pollen;
      }
      ctx.globalAlpha = (0.18 + 0.3 * pulse) * (1 - P.glow * 0.4) + P.glow * (0.35 + 0.55 * pulse);
      ctx.beginPath();
      ctx.arc(x, y, mote.r * (1 + P.glow * 0.4) * P.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawStreaks(ctx, scene, time, width, height, streaksAmount, speed, roll, C) {
  if (streaksAmount <= 0.01 && speed <= 0.01) return;
  const amount = Math.max(streaksAmount, speed * 0.16);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate((roll * Math.PI) / 180);
  ctx.translate(-width / 2, -height / 2);
  for (const streak of scene.streaks) {
    const travel = (time * streak.speed * (0.35 + speed) * 900) % (width * 1.7);
    const x = width * 1.2 - travel;
    const y = streak.y * height;
    const len = width * streak.len * (0.4 + speed * 0.8);
    const gradient = ctx.createLinearGradient(x - len, y, x, y);
    const alpha = streak.alpha * amount;
    gradient.addColorStop(0, `${C.streak}0)`);
    gradient.addColorStop(0.6, `${C.streak}${alpha})`);
    gradient.addColorStop(1, `${C.streak}0)`);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 1.4 + streak.len * 2.2;
    ctx.beginPath();
    ctx.moveTo(x - len, y + streak.tilt * len);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCelebration(ctx, scene, runnerX, celebrateT, time, C) {

  const pulse = 0.85 + Math.sin(time * 3) * 0.12;
  const halo = ctx.createRadialGradient(runnerX, -78, 8, runnerX, -78, 112 * pulse);
  halo.addColorStop(0, "rgba(255,226,150,0.3)");
  halo.addColorStop(0.5, "rgba(255,222,143,0.09)");
  halo.addColorStop(1, "rgba(255,222,143,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(runnerX - 170, -250, 340, 320);

  for (const spark of scene.sparks) {
    const t = clamp((celebrateT - spark.delay) / 0.85, 0, 1);
    if (t <= 0) continue;
    const eased = easeInOutQuart(t) * (1.04 - t * 0.28);
    const x = runnerX + Math.cos(spark.angle) * spark.dist * eased;
    const y = -80 + Math.sin(spark.angle) * spark.dist * eased * 0.82;
    ctx.globalAlpha = (1 - t) * 0.95;
    ctx.fillStyle = C.spark;
    ctx.beginPath();
    ctx.arc(x, y, spark.size * (1 - t * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawVignette(ctx, width, height, C) {
  const gradient = ctx.createRadialGradient(
    width / 2,
    height * 0.46,
    Math.min(width, height) * 0.32,
    width / 2,
    height * 0.46,
    Math.max(width, height) * 0.78
  );
  gradient.addColorStop(0, C.vignetteInner);
  gradient.addColorStop(1, C.vignetteOuter);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

export function drawFrame(ctx, options) {
  const {
    scene,
    width,
    height,
    camera,
    runnerX,
    pose,
    characterId = "pebble",
    bodyColor = "#0A0704",
    time = 0,
    speed = 0.5,
    trail = null,
    celebrateT = 0,
    runnerHeight = 150,
    backdropScale = 0.3,
    theme = meadowTheme,
  } = options;

  const C = theme.colors;

  const zoom = camera.zoom;
  const cam = { x: camera.x, y: camera.y };
  const view = { hw: width / 2 / zoom + 140, hh: height / 2 / zoom + 140 };
  const roll = (camera.roll * Math.PI) / 180;

  ctx.clearRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(roll);
  ctx.scale(zoom, zoom);
  ctx.translate(-cam.x, -cam.y);

  withParallax(ctx, cam, PARALLAX.sky, () => {
    const top = cam.y - view.hh - 700;
    const bottom = cam.y + view.hh + 700;
    const skyX = cam.x * PARALLAX.sky;
    const gradient = ctx.createLinearGradient(0, -1500, 0, -70);
    gradient.addColorStop(0, C.skyTop);
    gradient.addColorStop(0.62, C.skyMid);
    gradient.addColorStop(1, C.skyHorizon);
    ctx.fillStyle = gradient;
    ctx.fillRect(skyX - view.hw - 800, top, (view.hw + 800) * 2, bottom - top);

    if (theme.sky.stars > 0.01) {
      const starLeft = skyX - view.hw - 300;
      const starRight = skyX + view.hw + 300;
      const starTile0 = Math.floor(starLeft / CLOUD_TILE);
      const starTile1 = Math.ceil(starRight / CLOUD_TILE);
      ctx.fillStyle = C.star;
      for (let tile = starTile0; tile <= starTile1; tile += 1) {
        for (const star of scene.stars) {
          const x = tile * CLOUD_TILE + star.x;
          if (x < starLeft || x > starRight) continue;
          const twinkle = 0.5 + 0.5 * Math.sin(time * 1.3 + star.phase);
          ctx.globalAlpha = theme.sky.stars * (0.35 + 0.55 * twinkle);
          ctx.beginPath();
          ctx.arc(x, star.y, star.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    const sunX = skyX * 0.35 + 120;
    const orbY = theme.sky.orbY;
    const orbR = theme.sky.orbR;
    const sun = ctx.createRadialGradient(sunX, orbY, 10, sunX, orbY, orbR);
    sun.addColorStop(0, C.sunCore);
    sun.addColorStop(0.35, C.sunHalo);
    sun.addColorStop(1, `${C.sunOuter}0)`);
    ctx.fillStyle = sun;
    ctx.fillRect(sunX - orbR - 10, orbY - orbR - 10, (orbR + 10) * 2, (orbR + 10) * 2);
  });

  withParallax(ctx, cam, PARALLAX.clouds, () => {
    drawClouds(ctx, scene, time, cam, view, C);
    drawBirds(ctx, scene.birds, theme.scenery.birds, time, cam, view);
  });

  withParallax(ctx, cam, PARALLAX.hillsFar, () => {
    drawHills(ctx, scene.hills.far, C.hillsFar, cam, view, PARALLAX.hillsFar);
    drawTreeClumps(
      ctx,
      scene.trees.far,
      scene.hills.far,
      theme.scenery.trees,
      cam,
      view,
      PARALLAX.hillsFar
    );
  });
  withParallax(ctx, cam, PARALLAX.valley, () =>
    drawValley(ctx, theme.scenery.valley, time, cam, view)
  );
  withParallax(ctx, cam, PARALLAX.hillsNear, () => {
    drawHills(ctx, scene.hills.near, C.hillsNear, cam, view, PARALLAX.hillsNear);
    drawTreeClumps(
      ctx,
      scene.trees.near,
      scene.hills.near,
      theme.scenery.trees,
      cam,
      view,
      PARALLAX.hillsNear
    );
  });

  withParallax(ctx, cam, PARALLAX.ground, () => {
    const gradient = ctx.createLinearGradient(0, -82, 0, 210);
    gradient.addColorStop(0, C.groundTop);
    gradient.addColorStop(1, C.groundBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(cam.x - view.hw, -82, view.hw * 2, 320);
    drawGroundTexture(ctx, scene, cam, view, C);
  });

  withParallax(ctx, cam, PARALLAX.grassFar, () =>
    drawBladeLayer(ctx, BLADE_LAYERS[0], scene.blades.far, time, cam, view, 1, theme.layers.far, theme.glowTips)
  );
  withParallax(ctx, cam, PARALLAX.grassMid, () => {
    drawProps(ctx, scene.props, theme.scenery.props, time, cam, view, PARALLAX.grassMid);
    drawFlowers(ctx, scene.flowers.far, theme.scenery.flowers, time, cam, view, PARALLAX.grassMid);
    drawBladeLayer(ctx, BLADE_LAYERS[1], scene.blades.mid, time, cam, view, 1, theme.layers.mid, theme.glowTips);
  });

  withParallax(ctx, cam, PARALLAX.ground, () => {
    drawPath(ctx, cam, view, C);
    drawRocks(ctx, scene.rocks, theme.scenery.rocks, cam, view);
    drawDust(ctx, scene, runnerX, time, speed, C);
    if (trail) drawTrail(ctx, trail);
  });

  withParallax(ctx, cam, PARALLAX.grassNear, () => {
    drawBladeLayer(ctx, BLADE_LAYERS[2], scene.blades.near, time, cam, view, 1, theme.layers.near, theme.glowTips);
    drawFlowers(ctx, scene.flowers.near, theme.scenery.flowers, time, cam, view, PARALLAX.grassNear);
    drawButterflies(
      ctx,
      scene.butterflies,
      theme.scenery.butterflies,
      time,
      cam,
      view,
      PARALLAX.grassNear
    );
  });

  const drawBackdrop = (id, alpha) =>
    drawBiomeBackdrop(ctx, {
      id,
      alpha,
      scale: backdropScale,
      cam,
      view,
      colors: C,
    });

  let backdropDrawn = false;
  if (theme.backdropPrev) {
    backdropDrawn = drawBackdrop(theme.backdropPrev, theme.backdropPrevAlpha ?? 1) || backdropDrawn;
  }
  if (theme.backdrop) {
    backdropDrawn = drawBackdrop(theme.backdrop, theme.backdropAlpha ?? 0) || backdropDrawn;
  }

  if (backdropDrawn) {
    withParallax(ctx, cam, PARALLAX.ground, () => {
      drawDust(ctx, scene, runnerX, time, speed, C);
      if (trail) drawTrail(ctx, trail);
    });
  }

  withParallax(ctx, cam, PARALLAX.ground, () => {
    ctx.fillStyle = "rgba(23,16,9,0.26)";
    ctx.beginPath();
    ctx.ellipse(runnerX - 4, 2, 34, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    drawRunner(ctx, characterId, pose, bodyColor, runnerX, C, runnerHeight, theme.avatarGrade);
  });

  if (!backdropDrawn) {
    const lensBoost = 0.5 + camera.lens * 0.75;
    ctx.save();
    ctx.globalAlpha = 0.35 + camera.lens * 0.62;
    withParallax(ctx, cam, PARALLAX.grassLens, () =>
      drawBladeLayer(ctx, BLADE_LAYERS[3], scene.blades.lens, time, cam, view, lensBoost, theme.layers.lens, theme.glowTips)
    );
    ctx.restore();
  }

  withParallax(ctx, cam, PARALLAX.pollen, () => drawPollen(ctx, scene, time, cam, view, theme));

  if (celebrateT > 0) {
    withParallax(ctx, cam, PARALLAX.ground, () =>
      drawCelebration(ctx, scene, runnerX, celebrateT, time, C)
    );
  }

  ctx.restore();

  drawStreaks(ctx, scene, time, width, height, camera.streaks, speed, camera.roll, C);
  drawVignette(ctx, width, height, C);
}

export { CHARACTERS as RUNNER_CHARACTERS };
