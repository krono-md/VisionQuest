export const CELEBRATION_MS = 2200;
export const MIN_RUN_MS = 7000;
export const MAX_RUN_MS = 14000;
export const WORLD_PX_PER_METER = 0.48;
export const WORLD_TILE = 240;
export const FAR_TREE_TILE = 360;
export const NEAR_TREE_TILE = 300;
export const FAR_TREE_PARALLAX = 0.22;
export const NEAR_TREE_PARALLAX = 0.62;
export const WORLD_SPEED_PX_PER_S = 700;
const RUN_CURVE_SAMPLES = 600;
const RUN_START_SPEED_RATIO = 0.28;
const RUN_BRAKE_START = 0.8;
const RUN_CADENCE_BRAKE_START = 0.68;
const RUN_CYCLE_SLOW = 0.72;
const RUN_CYCLE_FAST = 0.26;
const RUN_CADENCE_BRAKE = 2.2;
export const RUN_BASE_CYCLE = 0.6;

function runSpeedAt(value) {
  const t = Math.min(Math.max(value, 0), 1);
  const ramp = RUN_START_SPEED_RATIO + (1 - RUN_START_SPEED_RATIO) * t;

  if (t <= RUN_BRAKE_START) return ramp;

  const brakeT = (t - RUN_BRAKE_START) / (1 - RUN_BRAKE_START);
  return ramp * (1 - brakeT * brakeT * (3 - 2 * brakeT));
}

const RUN_SPEED_PEAK = runSpeedAt(RUN_BRAKE_START);
const RUN_PROGRESS_TABLE = (() => {
  const table = new Float64Array(RUN_CURVE_SAMPLES + 1);
  let distance = 0;
  let previous = runSpeedAt(0);

  for (let index = 1; index <= RUN_CURVE_SAMPLES; index += 1) {
    const speed = runSpeedAt(index / RUN_CURVE_SAMPLES);
    distance += (previous + speed) / 2 / RUN_CURVE_SAMPLES;
    table[index] = distance;
    previous = speed;
  }

  for (let index = 0; index <= RUN_CURVE_SAMPLES; index += 1) {
    table[index] /= distance;
  }

  return table;
})();

export function runDurationForMeters(meters) {
  return Math.max(MIN_RUN_MS, Math.min(MAX_RUN_MS, Number(meters) * 6));
}

export function runProgressAt(value) {
  const scaled = Math.min(Math.max(value, 0), 1) * RUN_CURVE_SAMPLES;
  const index = Math.min(Math.floor(scaled), RUN_CURVE_SAMPLES - 1);
  const mix = scaled - index;
  return RUN_PROGRESS_TABLE[index] + (RUN_PROGRESS_TABLE[index + 1] - RUN_PROGRESS_TABLE[index]) * mix;
}

function runCadenceAt(value) {
  const speed = Math.min(runSpeedAt(value) / RUN_SPEED_PEAK, 1);
  const base = RUN_CYCLE_SLOW + (RUN_CYCLE_FAST - RUN_CYCLE_SLOW) * speed;
  const brakeT = Math.min(
    Math.max((value - RUN_CADENCE_BRAKE_START) / (1 - RUN_CADENCE_BRAKE_START), 0),
    1
  );
  const brake = brakeT * brakeT * (3 - 2 * brakeT);
  return base * (1 + RUN_CADENCE_BRAKE * brake);
}

export function moveLayerPx(element, px, tile) {
  if (!element) return;
  const wrapped = ((px % tile) + tile) % tile;
  element.setAttribute("transform", `translate(${-wrapped} 0)`);
}

export function moveScenery(world, farTrees, nearTrees, px) {
  moveLayerPx(world, px, WORLD_TILE);
  moveLayerPx(farTrees, px * FAR_TREE_PARALLAX, FAR_TREE_TILE);
  moveLayerPx(nearTrees, px * NEAR_TREE_PARALLAX, NEAR_TREE_TILE);
}

const animationCache = new WeakMap();
export function paceRunner(runner, value) {
  if (!runner) return;
  const rate = RUN_BASE_CYCLE / runCadenceAt(value);
  let animations = animationCache.get(runner);

  if (!animations) {
    animations = (runner.getAnimations?.({ subtree: true }) ?? []).filter((animation) =>
      animation.animationName?.startsWith("vq-runner-")
    );
    // CSS animations can appear a frame after the running class is applied.
    if (!animations.length) return;
    animationCache.set(runner, animations);
  }

  animations.forEach((animation) => {
    if (typeof animation.updatePlaybackRate === "function") {
      animation.updatePlaybackRate(rate);
    } else if (!animation.pending) {
      animation.playbackRate = rate;
    }
  });
}
