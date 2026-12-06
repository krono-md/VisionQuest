const TRANSITION_M = 500;

const LAYER_KEYS = ["far", "mid", "near", "lens"];
const SCENERY_KEYS = ["flowers", "rocks", "trees", "props", "valley", "birds", "butterflies"];

const meadowSpec = {
  id: "meadow",
  name: "Golden Meadow",
  unlockAt: 0,
  backdrop: "meadow",
  colors: {
    skyTop: "#7FB4DC",
    skyMid: "#A9CFE4",
    skyHorizon: "#F2E3B6",
    sunCore: "rgba(255,238,188,0.95)",
    sunHalo: "rgba(255,226,150,0.5)",
    sunOuter: "rgba(255,226,150,",
    star: "#DCE6FF",
    cloud: "#FFFBF2",
    cloudShade: "#E8D3AC",
    hillsFar: "#A3BC7E",
    hillsNear: "#82A75F",
    groundTop: "#8BB057",
    groundBottom: "#4E7329",
    groundStreak: "#3F6121",
    groundTexture: "rgba(63,97,33,0.16)",
    dust: "#D9C08A",
    pollen: "#FFF3C8",
    streak: "rgba(255,246,223,",
    rim: "rgba(240,192,110,0.75)",
    spark: "#F4CC62",
    vignetteInner: "rgba(0,0,0,0)",
    vignetteOuter: "rgba(28,18,8,0.34)",
    pathBase: "#E1CC99",
    pathCore: "rgba(240,222,178,0.55)",
    pathEdge: "rgba(122,92,42,0.13)",
    pathPebble: "rgba(122,92,42,0.16)",
  },
  layers: {
    far: { base: "#A2BD69", highlight: "#BCCF80", tipGlow: "#F4CC62" },
    mid: { base: "#7FA44B", highlight: "#98B95B", tipGlow: "#F4CC62" },
    near: { base: "#5C8132", highlight: "#77A043", tipGlow: "#F4CC62" },
    lens: { base: "#3E5C1F", highlight: "#4F7129", tipGlow: "#F4CC62" },
  },
  sky: { stars: 0, orbY: -620, orbR: 420 },
  glowTips: 0,
  particle: { drift: 1, sway: 14, glow: 0, fall: 0, size: 1 },
  scenery: {
    flowers: {
      bloomA: "#E8886A",
      bloomB: "#F4CC62",
      bloomC: "#FFF3C8",
      bloomD: "#E8A0B4",
      stem: "#6E9448",
      center: "#F7EFDD",
      density: 1,
    },
    rocks: { base: "#A78F6C", light: "#C9B48E", shade: "rgba(74,56,28,0.22)", density: 0.9 },
    trees: {
      shape: "clump",
      canopy: "#6E9448",
      light: "#87AC5F",
      trunk: "rgba(64,48,22,0.42)",
      density: 1,
    },
    props: { shape: "none", main: "#6E9448", light: "#87AC5F", accent: "#4E7329", density: 0 },
    valley: {
      haze: "rgba(210,222,170,0.45)",
      lake: "#8FB4C8",
      shimmer: "rgba(240,238,210,0.5)",
      density: 0.9,
    },
    birds: { color: "rgba(40,32,18,0.55)", density: 0.8 },
    butterflies: { colorA: "#E8886A", colorB: "#F4CC62", density: 0.8 },
  },
};

const nightSpec = {
  id: "night",
  name: "Starfall Ridge",
  unlockAt: 100000,
  backdrop: "night",
  // The imported ridge is much darker than the daylight biomes. Knock the
  // avatar's brightness and saturation down so it reads as moonlight, not sun.
  avatarGrade: { brightness: 0.82, saturation: 0.74 },
  colors: {
    skyTop: "#1B2450",
    skyMid: "#2E3A6B",
    skyHorizon: "#4A5387",
    sunCore: "rgba(234,240,250,0.95)",
    sunHalo: "rgba(198,210,240,0.4)",
    sunOuter: "rgba(198,210,240,",
    star: "#DCE6FF",
    cloud: "#3A4572",
    cloudShade: "#2A3258",
    hillsFar: "#2A3560",
    hillsNear: "#202A4E",
    groundTop: "#2C3A63",
    groundBottom: "#17203E",
    groundStreak: "#12192F",
    groundTexture: "rgba(18,25,47,0.2)",
    dust: "#6E77A6",
    pollen: "#F4CC62",
    streak: "rgba(190,205,255,",
    rim: "rgba(170,190,240,0.7)",
    spark: "#F4CC62",
    vignetteInner: "rgba(0,0,0,0)",
    vignetteOuter: "rgba(10,12,30,0.42)",
    pathBase: "#4C5578",
    pathCore: "rgba(122,132,178,0.5)",
    pathEdge: "rgba(12,16,38,0.35)",
    pathPebble: "rgba(10,14,32,0.4)",
  },
  layers: {
    far: { base: "#3E5578", highlight: "#556E96", tipGlow: "#F4CC62" },
    mid: { base: "#2F4468", highlight: "#42597F", tipGlow: "#F4CC62" },
    near: { base: "#243657", highlight: "#354B72", tipGlow: "#F4CC62" },
    lens: { base: "#1A2947", highlight: "#2A3C5E", tipGlow: "#F4CC62" },
  },
  sky: { stars: 1, orbY: -620, orbR: 380 },
  glowTips: 1,
  particle: { drift: 0.35, sway: 26, glow: 1, fall: 0, size: 1 },
  scenery: {
    flowers: {
      bloomA: "#B8C4F0",
      bloomB: "#E8D9FF",
      bloomC: "#9FB4E8",
      bloomD: "#D9C4F0",
      stem: "#2F4468",
      center: "#DCE6FF",
      density: 0.7,
    },
    rocks: { base: "#3D4870", light: "#55618C", shade: "rgba(8,10,28,0.4)", density: 0.8 },
    trees: {
      shape: "clump",
      canopy: "#232F58",
      light: "#2E3C6C",
      trunk: "rgba(6,8,22,0.5)",
      density: 0.85,
    },
    props: { shape: "none", main: "#2F4468", light: "#42597F", accent: "#243657", density: 0 },
    valley: {
      haze: "rgba(20,26,52,0.5)",
      lake: "#2A3860",
      shimmer: "rgba(160,180,240,0.3)",
      density: 0.8,
    },
    birds: { color: "rgba(10,12,30,0.5)", density: 0 },
    butterflies: { colorA: "#B8C4F0", colorB: "#E8D9FF", density: 0.15 },
  },
};

const pinesSpec = {
  id: "pines",
  name: "Whispering Pines",
  unlockAt: 10000,
  backdrop: "pines",
  colors: {
    skyTop: "#5C7FA6",
    skyMid: "#8FAEC4",
    skyHorizon: "#D9E2C8",
    sunCore: "rgba(255,248,222,0.92)",
    sunHalo: "rgba(240,232,196,0.45)",
    sunOuter: "rgba(240,232,196,",
    star: "#DCE6FF",
    cloud: "#EDF2F0",
    cloudShade: "#C6D2CE",
    hillsFar: "#4E7A62",
    hillsNear: "#3C6350",
    groundTop: "#5E8A5A",
    groundBottom: "#2F5238",
    groundStreak: "#24402B",
    groundTexture: "rgba(36,64,43,0.16)",
    dust: "#A8B896",
    pollen: "#E8F0D8",
    streak: "rgba(220,236,225,",
    rim: "rgba(240,192,110,0.75)",
    spark: "#F4CC62",
    vignetteInner: "rgba(0,0,0,0)",
    vignetteOuter: "rgba(18,26,16,0.34)",
    pathBase: "#B9A27E",
    pathCore: "rgba(201,182,146,0.5)",
    pathEdge: "rgba(70,56,32,0.16)",
    pathPebble: "rgba(60,48,26,0.2)",
  },
  layers: {
    far: { base: "#5E8A5A", highlight: "#7CA470", tipGlow: "#F4CC62" },
    mid: { base: "#4A7248", highlight: "#5F8A54", tipGlow: "#F4CC62" },
    near: { base: "#38592F", highlight: "#4B723C", tipGlow: "#F4CC62" },
    lens: { base: "#243E22", highlight: "#32522C", tipGlow: "#F4CC62" },
  },
  sky: { stars: 0, orbY: -620, orbR: 400 },
  glowTips: 0,
  particle: { drift: 0.8, sway: 16, glow: 0, fall: 2, size: 1 },
  scenery: {
    flowers: {
      bloomA: "#B7C8E8",
      bloomB: "#E8D9F0",
      bloomC: "#FFF3C8",
      bloomD: "#A8C8E0",
      stem: "#4A7248",
      center: "#F7EFDD",
      density: 0.55,
    },
    rocks: { base: "#6E7A66", light: "#8E9A82", shade: "rgba(24,36,22,0.24)", density: 0.7 },
    trees: {
      shape: "conifer",
      canopy: "#2E5238",
      light: "#3E6648",
      trunk: "rgba(20,30,16,0.45)",
      density: 1,
    },
    props: {
      shape: "conifer",
      main: "#2E5238",
      light: "#3E6648",
      accent: "#24402B",
      density: 0.8,
    },
    valley: {
      haze: "rgba(190,210,196,0.5)",
      lake: "#7FA8C0",
      shimmer: "rgba(230,242,246,0.5)",
      density: 1,
    },
    birds: { color: "rgba(30,40,28,0.6)", density: 0.7 },
    butterflies: { colorA: "#D8C8F0", colorB: "#B7C8E8", density: 0.5 },
  },
};

const dunesSpec = {
  id: "dunes",
  name: "Sunscorch Dunes",
  unlockAt: 30000,
  backdrop: "dunes",
  colors: {
    skyTop: "#E8A65B",
    skyMid: "#F2C98A",
    skyHorizon: "#F6E2B4",
    sunCore: "rgba(255,242,200,0.98)",
    sunHalo: "rgba(255,214,140,0.55)",
    sunOuter: "rgba(255,214,140,",
    star: "#DCE6FF",
    cloud: "#FBEBD2",
    cloudShade: "#E8C79A",
    hillsFar: "#D9A86C",
    hillsNear: "#C48E52",
    groundTop: "#E0B578",
    groundBottom: "#B07E44",
    groundStreak: "#96682F",
    groundTexture: "rgba(150,104,47,0.16)",
    dust: "#E8CBA0",
    pollen: "#FFE9C0",
    streak: "rgba(255,240,210,",
    rim: "rgba(240,192,110,0.75)",
    spark: "#F4CC62",
    vignetteInner: "rgba(0,0,0,0)",
    vignetteOuter: "rgba(46,28,10,0.32)",
    pathBase: "#F2DFAE",
    pathCore: "rgba(250,232,190,0.55)",
    pathEdge: "rgba(140,102,50,0.16)",
    pathPebble: "rgba(130,92,42,0.2)",
  },
  layers: {
    far: { base: "#D2AF78", highlight: "#E2C392", tipGlow: "#F4CC62" },
    mid: { base: "#B0854E", highlight: "#C49A62", tipGlow: "#F4CC62" },
    near: { base: "#94682F", highlight: "#A87C42", tipGlow: "#F4CC62" },
    lens: { base: "#6E4A22", highlight: "#825A2E", tipGlow: "#F4CC62" },
  },
  sky: { stars: 0, orbY: -560, orbR: 460 },
  glowTips: 0,
  particle: { drift: 2.4, sway: 6, glow: 0, fall: 0, size: 0.8 },
  scenery: {
    flowers: {
      bloomA: "#E8A050",
      bloomB: "#F4CC62",
      bloomC: "#FFF0D0",
      bloomD: "#D98C48",
      stem: "#A8854E",
      center: "#FFF3D8",
      density: 0.22,
    },
    rocks: { base: "#B08256", light: "#D2A878", shade: "rgba(110,70,30,0.24)", density: 0.9 },
    trees: {
      shape: "clump",
      canopy: "#7E8A48",
      light: "#96A25C",
      trunk: "rgba(80,58,26,0.4)",
      density: 0.15,
    },
    props: {
      shape: "cacti",
      main: "#5E7A38",
      light: "#76924C",
      accent: "#48602C",
      density: 0.8,
    },
    valley: {
      haze: "rgba(246,226,180,0.6)",
      lake: "#8FB8C8",
      shimmer: "rgba(255,250,230,0.55)",
      density: 0.6,
    },
    birds: { color: "rgba(80,50,20,0.55)", density: 0.6 },
    butterflies: { colorA: "#E8A050", colorB: "#F4CC62", density: 0.2 },
  },
};

const frostSpec = {
  id: "frost",
  name: "Frostfield",
  unlockAt: 50000,
  backdrop: "frost",
  colors: {
    skyTop: "#9FB8D2",
    skyMid: "#C2D3E4",
    skyHorizon: "#EAF0F6",
    sunCore: "rgba(240,246,255,0.95)",
    sunHalo: "rgba(210,226,246,0.5)",
    sunOuter: "rgba(210,226,246,",
    star: "#DCE6FF",
    cloud: "#F4F8FC",
    cloudShade: "#D8E4F0",
    hillsFar: "#D7E2EE",
    hillsNear: "#BDCDDE",
    groundTop: "#E8EEF5",
    groundBottom: "#AFC2D6",
    groundStreak: "#8FA6C0",
    groundTexture: "rgba(143,166,192,0.18)",
    dust: "#DCE6F2",
    pollen: "#FFFFFF",
    streak: "rgba(235,244,255,",
    rim: "rgba(190,206,240,0.7)",
    spark: "#F4CC62",
    vignetteInner: "rgba(0,0,0,0)",
    vignetteOuter: "rgba(18,28,46,0.32)",
    pathBase: "#F4F8FC",
    pathCore: "rgba(255,255,255,0.6)",
    pathEdge: "rgba(110,136,172,0.18)",
    pathPebble: "rgba(110,136,172,0.22)",
  },
  layers: {
    far: { base: "#C2D2E4", highlight: "#D6E2F0", tipGlow: "#FFFFFF" },
    mid: { base: "#A8BCD4", highlight: "#BCCDE2", tipGlow: "#FFFFFF" },
    near: { base: "#8CA4C2", highlight: "#A2B8D2", tipGlow: "#FFFFFF" },
    lens: { base: "#64789A", highlight: "#7A8EB0", tipGlow: "#FFFFFF" },
  },
  sky: { stars: 0, orbY: -600, orbR: 420 },
  glowTips: 0,
  particle: { drift: 0.4, sway: 30, glow: 0, fall: 20, size: 1.7 },
  scenery: {
    flowers: {
      bloomA: "#E8D9F0",
      bloomB: "#FFFFFF",
      bloomC: "#C8D8F0",
      bloomD: "#DCE6F8",
      stem: "#A8BCD4",
      center: "#FFFFFF",
      density: 0.12,
    },
    rocks: { base: "#9AA8BE", light: "#B8C4D8", shade: "rgba(50,66,96,0.2)", density: 0.8 },
    trees: {
      shape: "clump",
      canopy: "#8E9CB8",
      light: "#A6B4CE",
      trunk: "rgba(60,72,96,0.4)",
      density: 0.5,
    },
    props: {
      shape: "birch",
      main: "#E8EEF6",
      light: "#FFFFFF",
      accent: "#5A6880",
      density: 0.8,
    },
    valley: {
      haze: "rgba(220,232,246,0.65)",
      lake: "#A8C0DC",
      shimmer: "rgba(255,255,255,0.5)",
      density: 1,
    },
    birds: { color: "rgba(60,72,96,0.5)", density: 0.25 },
    butterflies: { colorA: "#DCE6F8", colorB: "#FFFFFF", density: 0 },
  },
};

export const BIOMES = [meadowSpec, pinesSpec, dunesSpec, frostSpec, nightSpec];

function parseColor(value) {
  const s = value.trim();
  if (s.startsWith("#")) {
    const n = parseInt(s.slice(1), 16);
    return { kind: "hex", nums: [(n >> 16) & 255, (n >> 8) & 255, n & 255] };
  }
  const open = s.indexOf("(");
  const close = s.lastIndexOf(")");
  const body = close === -1 ? s.slice(open + 1) : s.slice(open + 1, close);
  const nums = body
    .split(",")
    .map((part) => parseFloat(part.trim()))
    .filter((v) => Number.isFinite(v));
  const kind = close === -1 ? "prefix" : s.startsWith("rgba") ? "rgba" : "rgb";
  return { kind, nums };
}

function formatColor(parsed, nums) {
  const clamped = nums.map((v) => Math.min(Math.max(v, 0), 255));
  if (parsed.kind === "hex") {
    const [r, g, b] = clamped.map((v) => Math.round(v));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }
  const [r, g, b] = clamped.map((v) => Math.round(v));
  const a = nums.length > 3 ? Math.min(Math.max(nums[3], 0), 1) : 1;
  if (parsed.kind === "prefix") return `rgba(${r},${g},${b},`;
  return `rgba(${r},${g},${b},${Math.round(a * 1000) / 1000})`;
}

function lerpNum(a, b, t) {
  return a + (b - a) * t;
}

const NEUTRAL_AVATAR_GRADE = { brightness: 1, saturation: 1 };

export function lerpColor(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const pa = parseColor(a);
  const pb = parseColor(b);
  const n = Math.min(pa.nums.length, pb.nums.length);
  const nums = [];
  for (let i = 0; i < n; i += 1) nums.push(lerpNum(pa.nums[i], pb.nums[i], t));
  return formatColor(pa, nums);
}

export function withAlpha(color, alpha) {
  const p = parseColor(color);
  const [r, g, b] = p.nums.map((v) => Math.round(v));
  return `rgba(${r},${g},${b},${Math.min(Math.max(alpha, 0), 1)})`;
}

function resolveTheme(a, b, t) {
  const colors = {};
  for (const key of Object.keys(a.colors)) colors[key] = lerpColor(a.colors[key], b.colors[key], t);
  const layers = {};
  for (const key of LAYER_KEYS) {
    layers[key] = {
      base: lerpColor(a.layers[key].base, b.layers[key].base, t),
      highlight: lerpColor(a.layers[key].highlight, b.layers[key].highlight, t),
      tipGlow: lerpColor(a.layers[key].tipGlow, b.layers[key].tipGlow, t),
    };
  }
  const scenery = {};
  for (const key of SCENERY_KEYS) {
    scenery[key] = {};
    for (const prop of Object.keys(a.scenery[key])) {
      const va = a.scenery[key][prop];
      const vb = b.scenery[key][prop];
      if (prop === "shape") scenery[key][prop] = t < 0.5 ? va : vb;
      else if (prop === "density") scenery[key][prop] = lerpNum(va, vb, t);
      else scenery[key][prop] = lerpColor(va, vb, t);
    }
  }
  const particle = {};
  for (const prop of ["drift", "sway", "glow", "fall", "size"]) {
    particle[prop] = lerpNum(a.particle[prop], b.particle[prop], t);
  }
  const gradeA = a.avatarGrade ?? NEUTRAL_AVATAR_GRADE;
  const gradeB = b.avatarGrade ?? NEUTRAL_AVATAR_GRADE;
  // Match the imported backdrop's fast fade-in so the avatar's lighting
  // changes with the scene rather than arriving late at the boundary.
  const gradeT = Math.min(1, t * 4);
  const avatarGrade = {
    brightness: lerpNum(gradeA.brightness, gradeB.brightness, gradeT),
    saturation: lerpNum(gradeA.saturation, gradeB.saturation, gradeT),
  };
  let backdrop = null;
  let backdropAlpha = 0;
  // When two imported backdrops meet, keep the outgoing one opaque underneath
  // while the incoming one fades in quickly. The incoming backdrop is fully
  // opaque before the biome boundary, so the procedural fallback never shows.
  let backdropPrev = null;
  let backdropPrevAlpha = 0;
  if (a.backdrop === b.backdrop) {
    backdrop = a.backdrop ?? null;
    backdropAlpha = backdrop ? 1 : 0;
  } else if (a.backdrop && b.backdrop) {
    backdrop = b.backdrop;
    backdropAlpha = Math.min(1, t * 4);
    backdropPrev = t < 0.25 ? a.backdrop : null;
    backdropPrevAlpha = backdropPrev ? 1 : 0;
  } else if (a.backdrop) {
    backdrop = a.backdrop;
    // Hold the imported scene until the last eighth of the transition, then
    // hand off to the procedural scene before the boundary.
    backdropAlpha = Math.max(0, Math.min(1, (0.5 - t) * 8));
  } else if (b.backdrop) {
    backdrop = b.backdrop;
    backdropAlpha = Math.min(1, t * 4);
  }

  const backdropState = { backdrop, backdropAlpha, backdropPrev, backdropPrevAlpha };

  return {
    colors,
    layers,
    scenery,
    sky: {
      stars: lerpNum(a.sky.stars, b.sky.stars, t),
      orbY: lerpNum(a.sky.orbY, b.sky.orbY, t),
      orbR: lerpNum(a.sky.orbR, b.sky.orbR, t),
    },
    glowTips: lerpNum(a.glowTips, b.glowTips, t),
    particle,
    avatarGrade,
    ...backdropState,
  };
}

const FULL_THEMES = BIOMES.map((spec) => resolveTheme(spec, spec, 0));

export const meadowTheme = FULL_THEMES[0];

function queryParam(name) {
  if (typeof location === "undefined") return null;
  try {
    return new URLSearchParams(location.search).get(name);
  } catch {
    return null;
  }
}

function forcedTheme() {
  const id = queryParam("vq-biome");
  if (!id) return null;
  const index = BIOMES.findIndex((spec) => spec.id === id);
  return index === -1 ? null : FULL_THEMES[index];
}

export function journeyOverride() {
  const raw = queryParam("vq-journey");
  const value = raw == null ? NaN : parseFloat(raw);
  return Number.isFinite(value) ? value : null;
}

export function biomeThemeAt(meters) {
  const forced = forcedTheme();
  if (forced) return forced;
  for (let i = BIOMES.length - 1; i >= 1; i -= 1) {
    const boundary = BIOMES[i].unlockAt;
    if (meters >= boundary + TRANSITION_M / 2) return FULL_THEMES[i];
    if (meters > boundary - TRANSITION_M / 2) {
      const t = (meters - (boundary - TRANSITION_M / 2)) / TRANSITION_M;
      return resolveTheme(BIOMES[i - 1], BIOMES[i], t * t * (3 - 2 * t));
    }
  }
  return FULL_THEMES[0];
}

export function nextBiome(meters) {
  for (const spec of BIOMES) {
    if (spec.unlockAt > meters) return spec;
  }
  return null;
}

export function biomeSpecAt(meters) {
  let current = BIOMES[0];
  for (const spec of BIOMES) {
    if (meters >= spec.unlockAt) current = spec;
  }
  return current;
}
