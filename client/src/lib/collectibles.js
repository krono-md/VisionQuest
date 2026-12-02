export const RARITIES = [
  { id: "common", name: "Common", color: "#9B8F7A", weight: 5500 },
  { id: "uncommon", name: "Uncommon", color: "#6FBF73", weight: 2700 },
  { id: "rare", name: "Rare", color: "#5AA7E8", weight: 1200 },
  { id: "epic", name: "Epic", color: "#B478E8", weight: 420 },
  { id: "legendary", name: "Legendary", color: "#E8A83E", weight: 140 },
  { id: "mythic", name: "Mythic", color: "#E85A3E", weight: 40 },
];

export const COLLECTIBLES = [
  { id: "bent-nail", name: "Bent Nail", rarity: "common", glyph: "🔩", flavor: "It had one job." },
  { id: "lucky-pebble", name: "Lucky Pebble", rarity: "common", glyph: "🪨", flavor: "Warm from the trail." },
  { id: "dusty-button", name: "Dusty Button", rarity: "common", glyph: "🔘", flavor: "Fits nothing you own." },
  { id: "old-shoelace", name: "Old Shoelace", rarity: "common", glyph: "🪢", flavor: "Retired with honor." },
  { id: "chewed-pencil", name: "Chewed Pencil", rarity: "common", glyph: "✏️", flavor: "Still writes. Barely." },
  { id: "bottle-cap", name: "Bottle Cap", rarity: "common", glyph: "🍾", flavor: "Flat, shiny, worthless. A treasure." },
  { id: "cracked-mug", name: "Cracked Mug", rarity: "common", glyph: "🍵", flavor: "Holds optimism, not coffee." },

  { id: "trail-mix", name: "Trail Mix", rarity: "uncommon", glyph: "🥜", flavor: "Pocket-sized morale." },
  { id: "smooth-stone", name: "Smooth Stone", rarity: "uncommon", glyph: "🪨", flavor: "Perfectly skippable." },
  { id: "copper-compass", name: "Copper Compass", rarity: "uncommon", glyph: "🧭", flavor: "Points roughly forward." },
  { id: "feather-charm", name: "Feather Charm", rarity: "uncommon", glyph: "🪶", flavor: "Weightless luck." },
  { id: "wildflower-seeds", name: "Wildflower Seeds", rarity: "uncommon", glyph: "🌱", flavor: "Plant them anywhere." },
  { id: "beeswax-candle", name: "Beeswax Candle", rarity: "uncommon", glyph: "🕯️", flavor: "Light for late trails." },
  { id: "cotton-bandana", name: "Cotton Bandana", rarity: "uncommon", glyph: "🧣", flavor: "The runner's classic." },

  { id: "silver-compass", name: "Silver Compass", rarity: "rare", glyph: "🧭", flavor: "Points to somewhere." },
  { id: "moonlit-arrowhead", name: "Moonlit Arrowhead", rarity: "rare", glyph: "🏹", flavor: "Cool to the touch." },
  { id: "jade-whistle", name: "Jade Whistle", rarity: "rare", glyph: "🎵", flavor: "Only the wind answers." },
  { id: "amber-lantern", name: "Amber Lantern", rarity: "rare", glyph: "🏮", flavor: "A captured sunset." },
  { id: "sapphire-marble", name: "Sapphire Marble", rarity: "rare", glyph: "🔵", flavor: "A whole sky, pocket-sized." },
  { id: "puzzle-box", name: "Etched Puzzle Box", rarity: "rare", glyph: "🎁", flavor: "Still unsolved." },
  { id: "star-chart", name: "Star Chart", rarity: "rare", glyph: "🗺️", flavor: "The old kind of GPS." },

  { id: "runed-gauntlet", name: "Runed Gauntlet", rarity: "epic", glyph: "🧤", flavor: "Old power, warm hum." },
  { id: "stormglass", name: "Stormglass Vial", rarity: "epic", glyph: "⛈️", flavor: "Tomorrow's weather, bottled." },
  { id: "ember-crown", name: "Ember Crown", rarity: "epic", glyph: "👑", flavor: "Worn by someone fast." },
  { id: "phoenix-quill", name: "Phoenix Quill", rarity: "epic", glyph: "🪶", flavor: "Writes in firelight." },
  { id: "skyforge-dagger", name: "Skyforge Dagger", rarity: "epic", glyph: "🗡️", flavor: "Forged above the clouds." },
  { id: "oracle-hourglass", name: "Oracle's Hourglass", rarity: "epic", glyph: "⏳", flavor: "The sand runs both ways." },

  { id: "phoenix-feather", name: "Phoenix Feather", rarity: "legendary", glyph: "🔥", flavor: "It will find you again." },
  { id: "world-tree-sapling", name: "World Tree Sapling", rarity: "legendary", glyph: "🌳", flavor: "An entire forest's patience." },
  { id: "celestial-map", name: "Celestial Map", rarity: "legendary", glyph: "🌌", flavor: "Every road, including yours." },
  { id: "dragons-eye", name: "Dragon's Eye Gem", rarity: "legendary", glyph: "🐉", flavor: "It blinks once a century." },
  { id: "sunfire-longsword", name: "Sunfire Longsword", rarity: "legendary", glyph: "⚔️", flavor: "Forged at high noon." },

  { id: "worldheart-shard", name: "Worldheart Shard", rarity: "mythic", glyph: "💎", flavor: "The world remembers its first step." },
  { id: "genesis-seed", name: "Genesis Seed", rarity: "mythic", glyph: "✨", flavor: "Everything starts somewhere." },
  { id: "first-runner-crown", name: "Crown of the First Runner", rarity: "mythic", glyph: "🏆", flavor: "Untouched by any finish line." },
  { id: "infinity-lace", name: "Infinity Lace", rarity: "mythic", glyph: "👟", flavor: "One shoe. Every road." },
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
    glyph: item.glyph,
    flavor: item.flavor,
  };
}

export function collectiblesOf(user) {
  return user?.collectibles ?? {};
}

export function totalCollected(user) {
  return Object.values(collectiblesOf(user)).reduce((sum, count) => sum + (Number(count) || 0), 0);
}

export function addCollectible(user, taskId, date, drop) {
  const awards = user?.collectibleAwards ?? {};
  const taskAwards = awards[taskId] ?? {};
  if (taskAwards[date]) return user;
  const counts = { ...collectiblesOf(user) };
  counts[drop.itemId] = (counts[drop.itemId] ?? 0) + 1;
  return {
    ...user,
    collectibles: counts,
    collectibleAwards: {
      ...awards,
      [taskId]: { ...taskAwards, [date]: { itemId: drop.itemId, rarity: drop.rarity, at: Date.now() } },
    },
  };
}

export function removeCollectibles(user, taskId, dates) {
  const awards = user?.collectibleAwards ?? {};
  const taskAwards = awards[taskId];
  if (!taskAwards) return user;

  const counts = { ...collectiblesOf(user) };
  for (const date of dates) {
    const record = taskAwards[date];
    if (!record) continue;
    counts[record.itemId] = Math.max(0, (counts[record.itemId] ?? 0) - 1);
    if (!counts[record.itemId]) delete counts[record.itemId];
    delete taskAwards[date];
  }

  const nextAwards = { ...awards };
  if (Object.keys(taskAwards).length) nextAwards[taskId] = taskAwards;
  else delete nextAwards[taskId];

  return { ...user, collectibles: counts, collectibleAwards: nextAwards };
}
