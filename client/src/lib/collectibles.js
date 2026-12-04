export const RARITIES = [
  { id: "common", name: "Common", color: "#9B8F7A", weight: 5500 },
  { id: "uncommon", name: "Uncommon", color: "#6FBF73", weight: 2700 },
  { id: "rare", name: "Rare", color: "#5AA7E8", weight: 1200 },
  { id: "epic", name: "Epic", color: "#B478E8", weight: 420 },
  { id: "legendary", name: "Legendary", color: "#E8A83E", weight: 140 },
  { id: "mythic", name: "Mythic", color: "#E85A3E", weight: 40 },
];

export const COLLECTIBLES = [
  { id: "bent-nail", name: "Bent Nail", rarity: "common", icon: "paperclip", flavor: "It had one job." },
  { id: "lucky-pebble", name: "Lucky Pebble", rarity: "common", icon: "clover", flavor: "Warm from the trail." },
  { id: "dusty-button", name: "Dusty Button", rarity: "common", icon: "circle-dot", flavor: "Fits nothing you own." },
  { id: "old-shoelace", name: "Old Shoelace", rarity: "common", icon: "spline", flavor: "Retired with honor." },
  { id: "chewed-pencil", name: "Chewed Pencil", rarity: "common", icon: "pencil", flavor: "Still writes. Barely." },
  { id: "bottle-cap", name: "Bottle Cap", rarity: "common", icon: "disc-3", flavor: "Flat, shiny, worthless. A treasure." },
  { id: "cracked-mug", name: "Cracked Mug", rarity: "common", icon: "coffee", flavor: "Holds optimism, not coffee." },

  { id: "trail-mix", name: "Trail Mix", rarity: "uncommon", icon: "nut", flavor: "Pocket-sized morale." },
  { id: "smooth-stone", name: "Smooth Stone", rarity: "uncommon", icon: "circle", flavor: "Perfectly skippable." },
  { id: "copper-compass", name: "Copper Compass", rarity: "uncommon", icon: "compass", flavor: "Points roughly forward." },
  { id: "feather-charm", name: "Feather Charm", rarity: "uncommon", icon: "feather", flavor: "Weightless luck." },
  { id: "wildflower-seeds", name: "Wildflower Seeds", rarity: "uncommon", icon: "flower-2", flavor: "Plant them anywhere." },
  { id: "beeswax-candle", name: "Beeswax Candle", rarity: "uncommon", icon: "flame-kindling", flavor: "Light for late trails." },
  { id: "cotton-bandana", name: "Cotton Bandana", rarity: "uncommon", icon: "shirt", flavor: "The runner's classic." },

  { id: "silver-compass", name: "Silver Compass", rarity: "rare", icon: "navigation", flavor: "Points to somewhere." },
  { id: "moonlit-arrowhead", name: "Moonlit Arrowhead", rarity: "rare", icon: "navigation-2", flavor: "Cool to the touch." },
  { id: "jade-whistle", name: "Jade Whistle", rarity: "rare", icon: "wind", flavor: "Only the wind answers." },
  { id: "amber-lantern", name: "Amber Lantern", rarity: "rare", icon: "lamp", flavor: "A captured sunset." },
  { id: "sapphire-marble", name: "Sapphire Marble", rarity: "rare", icon: "disc", flavor: "A whole sky, pocket-sized." },
  { id: "puzzle-box", name: "Etched Puzzle Box", rarity: "rare", icon: "puzzle", flavor: "Still unsolved." },
  { id: "star-chart", name: "Star Chart", rarity: "rare", icon: "map", flavor: "The old kind of GPS." },

  { id: "runed-gauntlet", name: "Runed Gauntlet", rarity: "epic", icon: "hand", flavor: "Old power, warm hum." },
  { id: "stormglass", name: "Stormglass Vial", rarity: "epic", icon: "cloud-lightning", flavor: "Tomorrow's weather, bottled." },
  { id: "ember-crown", name: "Ember Crown", rarity: "epic", icon: "crown", flavor: "Worn by someone fast." },
  { id: "phoenix-quill", name: "Phoenix Quill", rarity: "epic", icon: "pen-tool", flavor: "Writes in firelight." },
  { id: "skyforge-dagger", name: "Skyforge Dagger", rarity: "epic", icon: "sword", flavor: "Forged above the clouds." },
  { id: "oracle-hourglass", name: "Oracle's Hourglass", rarity: "epic", icon: "hourglass", flavor: "The sand runs both ways." },

  { id: "phoenix-feather", name: "Phoenix Feather", rarity: "legendary", icon: "flame", flavor: "It will find you again." },
  { id: "world-tree-sapling", name: "World Tree Sapling", rarity: "legendary", icon: "tree-deciduous", flavor: "An entire forest's patience." },
  { id: "celestial-map", name: "Celestial Map", rarity: "legendary", icon: "orbit", flavor: "Every road, including yours." },
  { id: "dragons-eye", name: "Dragon's Eye Gem", rarity: "legendary", icon: "eye", flavor: "It blinks once a century." },
  { id: "sunfire-longsword", name: "Sunfire Longsword", rarity: "legendary", icon: "swords", flavor: "Forged at high noon." },

  { id: "worldheart-shard", name: "Worldheart Shard", rarity: "mythic", icon: "diamond", flavor: "The world remembers its first step." },
  { id: "genesis-seed", name: "Genesis Seed", rarity: "mythic", icon: "sprout", flavor: "Everything starts somewhere." },
  { id: "first-runner-crown", name: "Crown of the First Runner", rarity: "mythic", icon: "trophy", flavor: "Untouched by any finish line." },
  { id: "infinity-lace", name: "Infinity Lace", rarity: "mythic", icon: "infinity", flavor: "One shoe. Every road." },
];

const COLLECTIBLE_LOOKUP = new Map(COLLECTIBLES.map((item) => [item.id, item]));
const RARITY_LOOKUP = new Map(RARITIES.map((rarity) => [rarity.id, rarity]));

export function collectibleById(id) {
  return COLLECTIBLE_LOOKUP.get(id) ?? null;
}

export function rarityById(id) {
  return RARITY_LOOKUP.get(id) ?? RARITIES[0];
}

export function rarityRank(id) {
  return RARITIES.findIndex((rarity) => rarity.id === id);
}

export function rollDrop(randomInt) {
  const total = RARITIES.reduce((sum, rarity) => sum + rarity.weight, 0);
  let roll = randomInt(total);
  let rarity = RARITIES[0];
  for (const candidate of RARITIES) {
    if (roll < candidate.weight) {
      rarity = candidate;
      break;
    }
    roll -= candidate.weight;
  }
  const pool = COLLECTIBLES.filter((item) => item.rarity === rarity.id);
  const item = pool[randomInt(pool.length)];
  return {
    itemId: item.id,
    name: item.name,
    rarity: rarity.id,
    icon: item.icon,
    flavor: item.flavor,
  };
}

export function collectiblesOf(user) {
  return user?.collectibles ?? {};
}

// One drop per completed quest per day, up to this many per day. The count is
// derived from date-keyed award history, so it naturally resets at midnight.
export const DAILY_COLLECTIBLE_CAP = 5;

export function collectiblesEarnedOn(user, date) {
  const taskIds = new Set();
  const history = user?.collectibleHistory ?? {};
  for (const [taskId, days] of Object.entries(history)) {
    if (days?.[date]) taskIds.add(taskId);
  }
  // Awards created before history tracking still count toward today's cap.
  const awards = user?.collectibleAwards ?? {};
  for (const [taskId, days] of Object.entries(awards)) {
    if (days?.[date]) taskIds.add(taskId);
  }
  return taskIds.size;
}

export function totalCollected(user) {
  return Object.values(collectiblesOf(user)).reduce((sum, count) => sum + (Number(count) || 0), 0);
}

function withItem(record) {
  if (!record) return null;
  const item = collectibleById(record.itemId);
  if (!item) return record;
  return {
    itemId: item.id,
    name: item.name,
    rarity: record.rarity ?? item.rarity,
    icon: item.icon,
    flavor: item.flavor,
    at: record.at,
  };
}

export function rememberedCollectible(user, taskId, date) {
  const record =
    user?.collectibleHistory?.[taskId]?.[date] ?? user?.collectibleAwards?.[taskId]?.[date];
  return withItem(record);
}

export function addCollectible(user, taskId, date, drop) {
  const awards = user?.collectibleAwards ?? {};
  const taskAwards = awards[taskId] ?? {};
  const history = user?.collectibleHistory ?? {};
  const taskHistory = history[taskId] ?? {};
  const remembered = taskAwards[date] ?? taskHistory[date];
  const record = withItem(remembered ?? drop) ?? drop;
  const stamped = { ...record, at: record.at ?? Date.now() };

  // The first drop for a quest and day is kept forever. Re-completing the same
  // day restores it instead of rolling again, so toggling cannot reroll rarity.
  const nextHistory = taskHistory[date]
    ? history
    : { ...history, [taskId]: { ...taskHistory, [date]: stamped } };

  if (taskAwards[date]) {
    return { ...user, collectibleHistory: nextHistory };
  }

  const counts = { ...collectiblesOf(user) };
  counts[stamped.itemId] = (counts[stamped.itemId] ?? 0) + 1;
  return {
    ...user,
    collectibles: counts,
    collectibleAwards: {
      ...awards,
      [taskId]: { ...taskAwards, [date]: stamped },
    },
    collectibleHistory: nextHistory,
  };
}

export function removeCollectibles(user, taskId, dates) {
  const awards = user?.collectibleAwards ?? {};
  const taskAwards = awards[taskId];
  if (!taskAwards) return user;

  const counts = { ...collectiblesOf(user) };
  const history = user?.collectibleHistory ?? {};
  const taskHistory = history[taskId] ?? {};
  const nextTaskHistory = { ...taskHistory };
  let historyChanged = false;

  for (const date of dates) {
    const record = taskAwards[date];
    if (!record) continue;
    counts[record.itemId] = Math.max(0, (counts[record.itemId] ?? 0) - 1);
    if (!counts[record.itemId]) delete counts[record.itemId];
    // Keep the original roll as history so re-completing restores that exact
    // item. This also backfills awards created before history was tracked.
    if (!nextTaskHistory[date]) {
      nextTaskHistory[date] = withItem(record) ?? record;
      historyChanged = true;
    }
    delete taskAwards[date];
  }

  const nextAwards = { ...awards };
  if (Object.keys(taskAwards).length) nextAwards[taskId] = taskAwards;
  else delete nextAwards[taskId];

  const nextHistory = historyChanged
    ? { ...history, [taskId]: nextTaskHistory }
    : history;

  return {
    ...user,
    collectibles: counts,
    collectibleAwards: nextAwards,
    collectibleHistory: nextHistory,
  };
}
