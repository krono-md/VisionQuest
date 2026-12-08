
const TAU = Math.PI * 2;

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function mix(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(t) {
  const v = clamp(t, 0, 1);
  return v * v * (3 - 2 * v);
}

export function easeInOutQuart(t) {
  const v = clamp(t, 0, 1);
  return v < 0.5 ? 8 * v * v * v * v : 1 - Math.pow(-2 * v + 2, 4) / 2;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CUTSCENE_KEYS = [
  { t: 0.0, zoom: 1.4, offX: -54, offY: -88, roll: 0, lens: 0.26, streaks: 0.0 },
  { t: 0.18, zoom: 4.0, offX: -2, offY: -95, roll: -4, lens: 0.3, streaks: 0.42, cut: true },
  { t: 0.3, zoom: 4.0, offX: -2, offY: -95, roll: -4, lens: 0.3, streaks: 0.42 },
  { t: 0.8, zoom: 1.4, offX: -54, offY: -88, roll: 0, lens: 0.26, streaks: 0.0 },
  { t: 1.0, zoom: 1.4, offX: -54, offY: -88, roll: 0, lens: 0.26, streaks: 0.0 },
];

const CARD_KEYS = [
  { t: 0.0, zoom: 0.86, offX: -42, offY: -88, roll: 0, lens: 0.3, streaks: 0.0 },
  { t: 0.18, zoom: 1.7, offX: -6, offY: -95, roll: -4, lens: 0.3, streaks: 0.42, cut: true },
  { t: 0.3, zoom: 1.7, offX: -6, offY: -95, roll: -4, lens: 0.3, streaks: 0.42 },
  { t: 0.8, zoom: 0.86, offX: -42, offY: -88, roll: 0, lens: 0.3, streaks: 0.0 },
  { t: 1.0, zoom: 0.86, offX: -42, offY: -88, roll: 0, lens: 0.3, streaks: 0.0 },
];

function cameraFromKeys(keys, value) {
  const t = clamp(value, 0, 1);
  let index = 0;
  while (index < keys.length - 2 && t > keys[index + 1].t) index += 1;
  const a = keys[index];
  const b = keys[index + 1];
  const raw = (t - a.t) / (b.t - a.t);

  const whip = Math.max(a.streaks, b.streaks) >= 0.5;
  const u = b.cut ? (raw >= 1 ? 1 : 0) : whip ? easeInOutQuart(raw) : smoothstep(raw);
  return {
    zoom: mix(a.zoom, b.zoom, u),
    offX: mix(a.offX, b.offX, u),
    offY: mix(a.offY, b.offY, u),
    roll: mix(a.roll, b.roll, u),
    lens: mix(a.lens, b.lens, u),
    streaks: mix(a.streaks, b.streaks, u),
    shot: index,
  };
}

export function cameraAt(value, variant = "cutscene", { idle = false, time = 0 } = {}) {
  const keys = variant === "card" ? CARD_KEYS : CUTSCENE_KEYS;

  const cam = idle
    ? { ...keys[keys.length - 1], shot: -1 }
    : cameraFromKeys(keys, value);

  if (idle) {
    cam.offY += Math.sin(time * 0.45) * 2.2;
    cam.zoom += Math.sin(time * 0.3) * 0.012;
    cam.roll += Math.sin(time * 0.22) * 0.35;
  }
  return cam;
}

const RUN_LEG_FRAMES = [
  [32, 10, -6],
  [24, 17, -4],
  [12, 22, 2],
  [-6, 15, 10],
  [-32, 24, 16],
  [-24, 62, 6],
  [-12, 95, -4],
  [6, 50, -12],
];

const RUN_ARM_FRAMES = [
  [38, -62],
  [30, -66],
  [18, -70],
  [2, -74],
  [-38, -78],
  [-30, -76],
  [-18, -72],
  [-2, -66],
];

const RUN_BODY_FRAMES = [
  { bob: 0, lean: 15, head: -1 },
  { bob: -5, lean: 16, head: -2 },
  { bob: -7, lean: 16, head: -2 },
  { bob: -4, lean: 17, head: 0 },
  { bob: 0, lean: 15, head: 2 },
  { bob: -5, lean: 15, head: 2 },
  { bob: -7, lean: 15, head: 1 },
  { bob: -4, lean: 15, head: -1 },
];

const DEG = Math.PI / 180;
const RUN_LOOP = RUN_LEG_FRAMES.length;
const RUN_HALF = RUN_LOOP / 2;

function blendLeg(from, to, u, scale) {
  return {
    thigh: mix(from[0], to[0], u) * DEG * scale,
    knee: mix(from[1], to[1], u) * DEG * scale,
    foot: mix(from[2], to[2], u) * DEG,
  };
}

// Elbows are negative: foreAngle = shoulder + elbow, so only a folded arm
// clears the torso and reads as a pump.
function blendArm(from, to, u, scale) {
  return {
    shoulder: mix(from[0], to[0], u) * DEG * scale,
    elbow: mix(from[1], to[1], u) * DEG,
  };
}

function runPoseAt(cycle, scale) {
  const phase = (((cycle % 1) + 1) % 1) * RUN_LOOP;
  const index = Math.floor(phase) % RUN_LOOP;
  const u = smoothstep(phase - Math.floor(phase));
  const next = (index + 1) % RUN_LOOP;

  // The far leg and arm ride the same profile half a step out of phase, so
  // the two sides can never fold together.
  const flipped = (index + RUN_HALF) % RUN_LOOP;
  const flippedNext = (flipped + 1) % RUN_LOOP;

  const body = RUN_BODY_FRAMES[index];
  const bodyNext = RUN_BODY_FRAMES[next];

  return {
    lean: mix(body.lean, bodyNext.lean, u) * DEG,
    bobY: mix(body.bob, bodyNext.bob, u),
    headTilt: mix(body.head, bodyNext.head, u) * DEG,
    legs: [
      blendLeg(RUN_LEG_FRAMES[index], RUN_LEG_FRAMES[next], u, scale),
      blendLeg(RUN_LEG_FRAMES[flipped], RUN_LEG_FRAMES[flippedNext], u, scale),
    ],
    arms: [
      blendArm(RUN_ARM_FRAMES[index], RUN_ARM_FRAMES[next], u, scale),
      blendArm(RUN_ARM_FRAMES[flipped], RUN_ARM_FRAMES[flippedNext], u, scale),
    ],
  };
}

export function computePose({ mode = "run", cycle = 0, speed = 0.5, time = 0 }) {
  if (mode === "celebrate") {
    const bounce = Math.abs(Math.sin(time * 3.1));
    return {
      lean: -0.06,
      bobY: -bounce * 7,
      headTilt: 0.12 + bounce * 0.05,
      legs: [
        { thigh: 0.28, knee: 0.5, foot: -0.15 },
        { thigh: -0.22, knee: 0.62, foot: -0.1 },
      ],
      arms: [
        { shoulder: 2.5 + Math.sin(time * 3.1) * 0.16, elbow: 0.42 },
        { shoulder: 2.42 - Math.sin(time * 3.1) * 0.16, elbow: 0.5 },
      ],
    };
  }

  if (mode === "idle") {
    const breathe = Math.sin(time * 1.5);
    return {
      lean: 0.035,
      bobY: breathe * 1.1,
      headTilt: breathe * 0.02,
      legs: [
        { thigh: 0.05, knee: 0.1, foot: 0 },
        { thigh: -0.04, knee: 0.13, foot: 0 },
      ],
      arms: [
        { shoulder: 0.1, elbow: 0.5 },
        { shoulder: -0.08, elbow: 0.54 },
      ],
    };
  }

  const scale = clamp(0.58 + speed * 0.47, 0.55, 1);
  const pose = runPoseAt(cycle, scale);
  pose.bobY *= 0.55 + speed * 0.45;
  pose.headTilt += Math.sin(cycle * TAU * 2) * 0.02;
  return pose;
}

export function initTrail(count = 8, segment = 9) {
  return {
    count,
    segment,
    points: Array.from({ length: count }, () => ({ x: 0, y: 0 })),
    ax: undefined,
    ay: undefined,
  };
}

export function stepTrail(trail, anchorX, anchorY, { dt, speed = 0.5, time = 0, resting = false }) {
  const f = clamp(dt * 60, 0.25, 2);

  if (trail.ax !== undefined) {
    const moveX = anchorX - trail.ax;
    const moveY = anchorY - trail.ay;
    for (const point of trail.points) {
      point.x += moveX;
      point.y += moveY;
    }
  }
  trail.ax = anchorX;
  trail.ay = anchorY;

  const windX = -(0.15 + speed * 3.8);
  const windY = 1 - speed * 1.6;
  const len = Math.hypot(windX, windY) || 1;
  const dirX = windX / len;
  const dirY = windY / len;
  const follow = clamp((resting ? 0.16 : 0.3) * f, 0, 0.85);

  trail.points[0].x = anchorX;
  trail.points[0].y = anchorY;

  for (let i = 1; i < trail.count; i += 1) {
    const point = trail.points[i];
    const previous = trail.points[i - 1];
    const reach = i / trail.count;
    const flutterX = Math.cos(time * 2.3 + i * 1.15) * (1.1 + speed * 3.4) * reach;
    const flutterY = Math.sin(time * 3.1 + i * 0.85) * (1.4 + speed * 5.2) * reach;
    const targetX = previous.x + dirX * trail.segment + flutterX;
    const targetY = previous.y + dirY * trail.segment + flutterY;
    point.x += (targetX - point.x) * follow;
    point.y += (targetY - point.y) * follow;
  }

  const maxLen = trail.segment * 1.12;
  for (let i = 1; i < trail.count; i += 1) {
    const previous = trail.points[i - 1];
    const point = trail.points[i];
    const dx = point.x - previous.x;
    const dy = point.y - previous.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxLen) {
      const k = maxLen / dist;
      point.x = previous.x + dx * k;
      point.y = previous.y + dy * k;
    }
  }
  return trail;
}
