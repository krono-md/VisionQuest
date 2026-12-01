
import {
  clamp,
  easeInOutQuart,
  mulberry32,
  smoothstep,
  stepTrail,
} from "./journey-cinema.js";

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
};

const COLORS = {
  skyTop: "#7FB4DC",
  skyMid: "#A9CFE4",
  skyHorizon: "#F2E3B6",
  sunCore: "rgba(255,238,188,0.95)",
  sunHalo: "rgba(255,226,150,0.5)",
  cloud: "#FFFBF2",
  cloudShade: "#E8D3AC",
  hillsFar: "#A3BC7E",
  hillsNear: "#82A75F",
  groundTop: "#8BB057",
  groundBottom: "#4E7329",
  groundStreak: "#3F6121",
  dust: "#D9C08A",
  pollen: "#FFF3C8",
  streak: "rgba(255,246,223,",
  rim: "rgba(240,192,110,0.75)",
  spark: "#F4CC62",
  vignetteInner: "rgba(0,0,0,0)",
  vignetteOuter: "rgba(28,18,8,0.34)",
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
    base: "#A2BD69",
    highlight: "#BCCF80",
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
    base: "#7FA44B",
    highlight: "#98B95B",
    sway: 2.6,
  },
  {
    key: "near",
    parallax: PARALLAX.grassNear,
    rootY: 22,
    minH: 52,
    maxH: 104,
    minW: 4,
    maxW: 7.4,
    count: 130,
    base: "#5C8132",
    highlight: "#77A043",
    sway: 4.2,
  },
  {
    key: "lens",
    parallax: PARALLAX.grassLens,
    rootY: 30,
    minH: 130,
    maxH: 285,
    minW: 7,
    maxW: 15,
    count: 30,
    base: "#3E5C1F",
    highlight: "#4F7129",
    sway: 8,
  },
];

const CHARACTERS = {
  pebble: {
    head: [{ type: "circle", cx: 80, cy: 41, r: 18.5 }],
    torso: { type: "rrect", x: 52, y: 56, w: 43, h: 50, r: 20 },
    hip: [71, 101], shoulder: [80, 63],
    thigh: 15, shin: 14, legWidth: 15.5, armWidth: 11, backFoot: 11, frontFoot: 13,
    armUpper: 15, armLower: 13,
  },
  wedge: {
    head: [{ type: "poly", pts: [[70, 64], [70, 33], [102, 23], [84, 52]] }],
    torso: { type: "rrect", x: 54, y: 55, w: 38, h: 48, r: 17, rot: -3 },
    hip: [70, 100], shoulder: [79, 62],
    thigh: 17, shin: 15, legWidth: 12.5, armWidth: 9.5, backFoot: 11, frontFoot: 14,
    armUpper: 16, armLower: 14,
  },
  pillar: {
    head: [{ type: "rrect", x: 67, y: 19, w: 24, h: 32, r: 9, rot: 2 }],
    torso: { type: "rrect", x: 56, y: 52, w: 31, h: 52, r: 13 },
    hip: [70, 101], shoulder: [77, 61],
    thigh: 17, shin: 15, legWidth: 12, armWidth: 9, backFoot: 11, frontFoot: 13,
    armUpper: 16, armLower: 14,
  },
  scout: {
    head: [
      { type: "circle", cx: 81, cy: 40, r: 15.5 },
      { type: "poly", pts: [[85, 30], [97, 15], [89, 33]] },
    ],
    torso: { type: "rrect", x: 59, y: 55, w: 32, h: 47, r: 15, rot: -2 },
    hip: [71, 99], shoulder: [79, 61],
    thigh: 16, shin: 15, legWidth: 11.5, armWidth: 9, backFoot: 10, frontFoot: 13,
    armUpper: 15.5, armLower: 13.5,
  },
  stack: {
    head: [{ type: "circle", cx: 78, cy: 41, r: 16.5 }],
    torso: { type: "circle", cx: 68, cy: 85, r: 26.5 },
    hip: [68, 104], shoulder: [85, 65],
    thigh: 13, shin: 12, legWidth: 15, armWidth: 10, backFoot: 10, frontFoot: 12,
    armUpper: 14, armLower: 12,
  },
  totem: {
    head: [{ type: "rrect", x: 63, y: 20, w: 33, h: 30, r: 8, rot: -2 }],
    accent: { type: "rrect", x: 66, y: 31, w: 27, h: 7.5, r: 3.7, rot: -2 },
    torso: { type: "rrect", x: 51, y: 52, w: 43, h: 53, r: 15 },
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

  return { clouds, hills, blades, dust, pollen, streaks, sparks, card };
}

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

function drawClouds(ctx, scene, time, cam, view) {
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
      ctx.fillStyle = COLORS.cloud;
      for (const puff of cloud.cloud.puffs) {
        ctx.beginPath();
        ctx.ellipse(puff.dx, puff.dy, puff.r, puff.r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = COLORS.cloudShade;
      ctx.globalAlpha = cloud.alpha * 0.4;
      ctx.beginPath();
      ctx.ellipse(0, cloud.cloud.flat * 0.4, 88, cloud.cloud.flat, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

function drawBladeLayer(ctx, layer, blades, time, cam, view, lensBoost) {
  const scroll = cam.x * layer.parallax;
  const left = scroll - view.hw - 30;
  const right = scroll + view.hw + 30;
  const tile0 = Math.floor(left / BLADE_TILE);
  const tile1 = Math.ceil(right / BLADE_TILE);
  const windTime = time * (1.35 + layer.sway * 0.06);

  const buildPath = (highlightOnly) => {
    ctx.beginPath();
    for (let tile = tile0; tile <= tile1; tile += 1) {
      const baseX = tile * BLADE_TILE;
      for (const blade of blades) {
        if (blade.highlight !== highlightOnly) continue;
        const x = baseX + blade.x;
        if (x < left || x > right) continue;
        const h = blade.h * lensBoost;
        const sway =
          Math.sin(windTime + blade.phase + x * 0.012) * (layer.sway + h * 0.045) +
          layer.sway * 0.6;
        const tipX = x + blade.bend + sway;
        const tipY = layer.rootY - h;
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

  ctx.fillStyle = layer.base;
  buildPath(false);
  ctx.fill();
  ctx.fillStyle = layer.highlight;
  buildPath(true);
  ctx.fill();
}

function drawGroundTexture(ctx, scene, cam, view) {
  const scroll = cam.x * PARALLAX.ground;
  const left = scroll - view.hw;
  const right = scroll + view.hw;
  const step = 46;
  const start = Math.floor(left / step) * step;
  ctx.strokeStyle = "rgba(63,97,33,0.16)";
  ctx.lineWidth = 2.4;
  for (let x = start; x < right; x += step) {
    const wobble = Math.sin(x * 0.013) * 12;
    ctx.beginPath();
    ctx.moveTo(x, -46 + wobble * 0.3);
    ctx.quadraticCurveTo(x + 22, -6 + wobble, x + 8, 60 + wobble * 1.6);
    ctx.stroke();
  }
}

const pathTopY = (x) => -26 + Math.sin(x * 0.011 + 1.2) * 3.2 + Math.sin(x * 0.032 + 2.04) * 1.5;
const pathBottomY = (x) => 8 + Math.sin(x * 0.009 + 3.4) * 3.6 + Math.sin(x * 0.028 + 5.78) * 1.7;

function drawPath(ctx, cam, view) {
  const scroll = cam.x * PARALLAX.ground;
  const left = scroll - view.hw - 80;
  const right = scroll + view.hw + 80;
  const top = pathTopY;
  const bottom = pathBottomY;

  ctx.fillStyle = "#E1CC99";
  ctx.beginPath();
  ctx.moveTo(left, top(left));
  for (let x = left + 24; x <= right; x += 24) ctx.lineTo(x, top(x));
  for (let x = right; x >= left; x -= 24) ctx.lineTo(x, bottom(x));
  ctx.closePath();
  ctx.fill();

  const coreTop = (x) => -11 + Math.sin(x * 0.013 + 0.6) * 2.4 + Math.sin(x * 0.036 + 1.02) * 1.1;
  const coreBottom = (x) => 3 + Math.sin(x * 0.01 + 2.2) * 2.5 + Math.sin(x * 0.03 + 3.74) * 1.2;
  ctx.fillStyle = "rgba(240,222,178,0.55)";
  ctx.beginPath();
  ctx.moveTo(left, coreTop(left));
  for (let x = left + 24; x <= right; x += 24) ctx.lineTo(x, coreTop(x));
  for (let x = right; x >= left; x -= 24) ctx.lineTo(x, coreBottom(x));
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(122,92,42,0.13)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, top(left));
  for (let x = left + 24; x <= right; x += 24) ctx.lineTo(x, top(x));
  ctx.stroke();

  ctx.fillStyle = "rgba(122,92,42,0.16)";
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

function drawShape(ctx, shape, fill) {
  if (Array.isArray(shape)) {
    for (const s of shape) drawShape(ctx, s, fill);
    return;
  }
  ctx.fillStyle = fill;
  if (shape.type === "circle") {
    ctx.beginPath();
    ctx.arc(shape.cx, shape.cy, shape.r, 0, Math.PI * 2);
    ctx.fill();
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

function drawRunnerBody(ctx, ch, pose, fill, accent = false) {
  const [hipX, hipY] = ch.hip;
  const [shoulderX, shoulderY] = ch.shoulder;

  drawLeg(ctx, ch, hipX - 6, hipY, pose.legs[1], ch.backFoot, fill);
  drawArm(ctx, ch, shoulderX - 7, shoulderY, pose.arms[1], fill);

  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(pose.lean);
  ctx.translate(-hipX, -hipY);
  drawShape(ctx, ch.torso, fill);

  ctx.save();
  const headPivotY = shoulderY - 6;
  ctx.translate(shoulderX, headPivotY);
  ctx.rotate(pose.headTilt - pose.lean * 0.6);
  ctx.translate(-shoulderX, -headPivotY);
  drawShape(ctx, ch.head, fill);
  if (accent && ch.accent) drawShape(ctx, ch.accent, COLORS.rim);
  ctx.restore();
  ctx.restore();

  drawArm(ctx, ch, shoulderX + 2, shoulderY, pose.arms[0], fill);
  drawLeg(ctx, ch, hipX + 5, hipY, pose.legs[0], ch.frontFoot, fill);
}

export function drawRunner(ctx, characterId, pose, bodyColor, runnerX = 0) {
  const ch = CHARACTERS[characterId] ?? CHARACTERS.pebble;
  ctx.save();
  ctx.translate(runnerX - CENTER_X, -GROUND_Y);

  ctx.save();
  ctx.translate(70, 72);
  ctx.scale(1.08, 1.08);
  ctx.translate(-70, -72);
  drawRunnerBody(ctx, ch, pose, COLORS.rim);
  ctx.restore();
  drawRunnerBody(ctx, ch, pose, bodyColor, true);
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

function drawDust(ctx, scene, runnerX, time, speed) {
  for (const puff of scene.dust) {
    const cycle = (time * (0.7 + speed * 1.6) + puff.phase) % 1;
    const x = runnerX - puff.dx - cycle * (26 + speed * 60);
    const y = -puff.dy - cycle * 12;
    ctx.globalAlpha = (1 - cycle) * (0.16 + speed * 0.22);
    ctx.fillStyle = COLORS.dust;
    ctx.beginPath();
    ctx.ellipse(x, y, puff.r * (1 + cycle * 1.7), puff.r * 0.5 * (1 + cycle), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPollen(ctx, scene, time, cam, view) {
  const scroll = cam.x * PARALLAX.pollen;
  const left = scroll - view.hw;
  const right = scroll + view.hw;
  const tile0 = Math.floor(left / BLADE_TILE);
  const tile1 = Math.ceil(right / BLADE_TILE);
  ctx.fillStyle = COLORS.pollen;
  for (let tile = tile0; tile <= tile1; tile += 1) {
    for (const mote of scene.pollen) {
      const x = tile * BLADE_TILE + mote.x + time * mote.drift;
      const y = mote.y + Math.sin(time * 0.8 + mote.phase) * 14;
      if (x < left || x > right) continue;
      ctx.globalAlpha = 0.18 + 0.3 * (0.5 + 0.5 * Math.sin(time + mote.phase));
      ctx.beginPath();
      ctx.arc(x, y, mote.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawStreaks(ctx, scene, time, width, height, streaksAmount, speed, roll) {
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
    gradient.addColorStop(0, `${COLORS.streak}0)`);
    gradient.addColorStop(0.6, `${COLORS.streak}${alpha})`);
    gradient.addColorStop(1, `${COLORS.streak}0)`);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 1.4 + streak.len * 2.2;
    ctx.beginPath();
    ctx.moveTo(x - len, y + streak.tilt * len);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCelebration(ctx, scene, runnerX, celebrateT, time) {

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
    ctx.fillStyle = COLORS.spark;
    ctx.beginPath();
    ctx.arc(x, y, spark.size * (1 - t * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawVignette(ctx, width, height) {
  const gradient = ctx.createRadialGradient(
    width / 2,
    height * 0.46,
    Math.min(width, height) * 0.32,
    width / 2,
    height * 0.46,
    Math.max(width, height) * 0.78
  );
  gradient.addColorStop(0, COLORS.vignetteInner);
  gradient.addColorStop(1, COLORS.vignetteOuter);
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
  } = options;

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
    const gradient = ctx.createLinearGradient(0, -1500, 0, -70);
    gradient.addColorStop(0, COLORS.skyTop);
    gradient.addColorStop(0.62, COLORS.skyMid);
    gradient.addColorStop(1, COLORS.skyHorizon);
    ctx.fillStyle = gradient;
    ctx.fillRect(cam.x - view.hw - 800, top, (view.hw + 800) * 2, bottom - top);

    const sunX = cam.x * 0.35 + 120;
    const sun = ctx.createRadialGradient(sunX, -620, 10, sunX, -620, 420);
    sun.addColorStop(0, COLORS.sunCore);
    sun.addColorStop(0.35, COLORS.sunHalo);
    sun.addColorStop(1, "rgba(255,226,150,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(sunX - 430, -1050, 860, 860);
  });

  withParallax(ctx, cam, PARALLAX.clouds, () => drawClouds(ctx, scene, time, cam, view));

  withParallax(ctx, cam, PARALLAX.hillsFar, () =>
    drawHills(ctx, scene.hills.far, COLORS.hillsFar, cam, view, PARALLAX.hillsFar)
  );
  withParallax(ctx, cam, PARALLAX.hillsNear, () =>
    drawHills(ctx, scene.hills.near, COLORS.hillsNear, cam, view, PARALLAX.hillsNear)
  );

  withParallax(ctx, cam, PARALLAX.ground, () => {
    const gradient = ctx.createLinearGradient(0, -82, 0, 210);
    gradient.addColorStop(0, COLORS.groundTop);
    gradient.addColorStop(1, COLORS.groundBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(cam.x - view.hw, -82, view.hw * 2, 320);
    drawGroundTexture(ctx, scene, cam, view);
  });

  withParallax(ctx, cam, PARALLAX.grassFar, () =>
    drawBladeLayer(ctx, BLADE_LAYERS[0], scene.blades.far, time, cam, view, 1)
  );
  withParallax(ctx, cam, PARALLAX.grassMid, () =>
    drawBladeLayer(ctx, BLADE_LAYERS[1], scene.blades.mid, time, cam, view, 1)
  );

  withParallax(ctx, cam, PARALLAX.ground, () => {
    drawPath(ctx, cam, view);
    drawDust(ctx, scene, runnerX, time, speed);
    if (trail) drawTrail(ctx, trail);

    ctx.fillStyle = "rgba(23,16,9,0.26)";
    ctx.beginPath();
    ctx.ellipse(runnerX - 4, 2, 34, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    drawRunner(ctx, characterId, pose, bodyColor, runnerX);
  });

  withParallax(ctx, cam, PARALLAX.grassNear, () =>
    drawBladeLayer(ctx, BLADE_LAYERS[2], scene.blades.near, time, cam, view, 1)
  );

  const lensBoost = 0.5 + camera.lens * 0.75;
  ctx.save();
  ctx.globalAlpha = 0.35 + camera.lens * 0.62;
  withParallax(ctx, cam, PARALLAX.grassLens, () =>
    drawBladeLayer(ctx, BLADE_LAYERS[3], scene.blades.lens, time, cam, view, lensBoost)
  );
  ctx.restore();

  withParallax(ctx, cam, PARALLAX.pollen, () => drawPollen(ctx, scene, time, cam, view));

  if (celebrateT > 0) {
    withParallax(ctx, cam, PARALLAX.ground, () =>
      drawCelebration(ctx, scene, runnerX, celebrateT, time)
    );
  }

  ctx.restore();

  drawStreaks(ctx, scene, time, width, height, camera.streaks, speed, camera.roll);
  drawVignette(ctx, width, height);
}

export { CHARACTERS as RUNNER_CHARACTERS };
