export const RARITIES = [
  { id: "common", name: "Common", color: "#9B8F7A", weight: 5500 },
  { id: "uncommon", name: "Uncommon", color: "#6FBF73", weight: 2700 },
  { id: "rare", name: "Rare", color: "#5AA7E8", weight: 1200 },
  { id: "epic", name: "Epic", color: "#B478E8", weight: 420 },
  { id: "legendary", name: "Legendary", color: "#E8A83E", weight: 140 },
  { id: "mythic", name: "Mythic", color: "#E85A3E", weight: 40 },
];

export const COLLECTIBLES = [
  { id: 'hidden-leaf-headband', name: 'Hidden Leaf Headband', rarity: 'common', icon: 'circle-dot', source: 'Naruto', flavor: 'Standard shinobi identification, worn by nearly every village ninja.' },
  { id: 'kunai', name: 'Kunai', rarity: 'common', icon: 'sword', source: 'Naruto', flavor: 'Mass-produced, endlessly recoverable, always in someone\'s back pocket.' },
  { id: 'ramen-ichiraku-bowl', name: 'Ramen Ichiraku Bowl', rarity: 'common', icon: 'coffee', source: 'Naruto', flavor: 'The most reliable comfort food in the Hidden Leaf.' },
  { id: 'straw-hat', name: 'Straw Hat', rarity: 'common', icon: 'crown', source: 'One Piece', flavor: 'Ordinary straw in function. Priceless in everything else.' },
  { id: 'den-den-mushi', name: 'Den Den Mushi', rarity: 'common', icon: 'eye', source: 'One Piece', flavor: 'Telepathic snails used like phones across the whole world.' },
  { id: 'log-pose', name: 'Log Pose', rarity: 'common', icon: 'compass', source: 'One Piece', flavor: 'Required navigation for anyone sailing the Grand Line.' },
  { id: 'explosive-tags', name: 'Explosive Tags', rarity: 'common', icon: 'pencil', source: 'Naruto', flavor: 'Disposable paper slips with a basic blast of chakra inside.' },

  { id: 'web-shooters', name: 'Web-Shooters', rarity: 'uncommon', icon: 'spline', source: 'MCU', flavor: 'Custom-engineered gadgets built purely for mobility.' },
  { id: 'hawkeyes-arrows', name: 'Hawkeye\'s Arrows', rarity: 'uncommon', icon: 'navigation-2', source: 'MCU', flavor: 'Explosive, grappling, and electric payloads on demand.' },
  { id: 'chitauri-blaster', name: 'Chitauri Blaster', rarity: 'uncommon', icon: 'flame-kindling', source: 'MCU', flavor: 'Salvaged alien energy weaponry. Far beyond human firearms.' },
  { id: 'red-guardians-shield', name: 'Red Guardian\'s Shield', rarity: 'uncommon', icon: 'disc', source: 'MCU', flavor: 'A heavy, durable metal shield modeled on the original.' },
  { id: 'quad-blasters', name: 'Star-Lord\'s Quad Blasters', rarity: 'uncommon', icon: 'disc-3', source: 'MCU', flavor: 'Elemental pistols, paired with a retractable space helmet.' },
  { id: 'taskmasters-sword', name: 'Taskmaster\'s Sword', rarity: 'uncommon', icon: 'swords', source: 'MCU', flavor: 'Built to replicate the fighting style of the one holding it.' },
  { id: 'clima-tact', name: 'Clima-Tact', rarity: 'uncommon', icon: 'wind', source: 'One Piece', flavor: 'A weather staff, upgraded with sky-island tech.' },

  { id: 'sling-ring', name: 'Sling Ring', rarity: 'rare', icon: 'circle', source: 'MCU', flavor: 'Two fingers and a motion. Interdimensional travel for the trained.' },
  { id: 'exo-7-falcon', name: 'Falcon\'s EXO-7 Wing', rarity: 'rare', icon: 'feather', source: 'MCU', flavor: 'Military-grade flight rig with fully articulated wings.' },
  { id: 'vibranium-arm', name: 'Winter Soldier\'s Vibranium Arm', rarity: 'rare', icon: 'hand', source: 'MCU', flavor: 'A Wakandan prosthetic granting superhuman strength.' },
  { id: 'vibranium-shield', name: 'Captain America\'s Shield', rarity: 'rare', icon: 'disc', source: 'MCU', flavor: 'Nearly indestructible vibranium that soaks up kinetic impacts.' },
  { id: 'flying-thunder-god-kunai', name: 'Flying Thunder God Kunai', rarity: 'rare', icon: 'navigation', source: 'Naruto', flavor: 'Three-pronged blades marked with space-time teleport seals.' },
  { id: 'kubikiribocho', name: 'Kubikiribōchō', rarity: 'rare', icon: 'sword', source: 'Naruto', flavor: 'The Executioner\'s Blade. It regrows itself from iron in blood.' },
  { id: 'yaka-arrow', name: 'Yaka Arrow', rarity: 'rare', icon: 'navigation-2', source: 'MCU', flavor: 'A whistle-controlled arrow that pierces armor at supersonic speed.' },

  { id: 'cloak-of-levitation', name: 'Cloak of Levitation', rarity: 'epic', icon: 'shirt', source: 'MCU', flavor: 'A sentient relic that flies, and defends its wearer unprompted.' },
  { id: 'pym-particles', name: 'Pym Particles', rarity: 'epic', icon: 'circle-dot', source: 'MCU', flavor: 'Subatomic shrinkage or gigantic growth, in one containment suit.' },
  { id: 'arc-reactor', name: 'Arc Reactor', rarity: 'epic', icon: 'orbit', source: 'MCU', flavor: 'Clean, endless power driving nanotech exosuits.' },
  { id: 'enma', name: 'Enma', rarity: 'epic', icon: 'swords', source: 'One Piece', flavor: 'A masterwork blade that forces out overwhelming Haki.' },
  { id: 'samehada', name: 'Samehada', rarity: 'epic', icon: 'nut', source: 'Naruto', flavor: 'A sentient, scale-covered greatsword that devours enemy chakra.' },
  { id: 'gunbai', name: 'Gunbai', rarity: 'epic', icon: 'wind', source: 'Naruto', flavor: 'An Uchiha war fan that eats chakra and answers with a wind blast.' },

  { id: 'mjolnir', name: 'Mjolnir', rarity: 'legendary', icon: 'hand', source: 'MCU', flavor: 'Uru enchanted to channel Thor\'s lightning and summon the Bifrost.' },
  { id: 'gungnir', name: 'Gungnir', rarity: 'legendary', icon: 'navigation', source: 'MCU', flavor: 'Odin\'s spear, channeling the Odinforce.' },
  { id: 'yoru', name: 'Yoru', rarity: 'legendary', icon: 'sword', source: 'One Piece', flavor: 'Mihawk\'s black blade. One of the Twelve Supreme Grade swords.' },
  { id: 'gum-gum-fruit', name: 'Gum-Gum Devil Fruit', rarity: 'legendary', icon: 'circle', source: 'One Piece', flavor: 'Physics-defying power, at the cost of ever swimming again.' },
  { id: 'ten-rings', name: 'The Ten Rings', rarity: 'legendary', icon: 'infinity', source: 'MCU', flavor: 'Ancient bangles granting energy projection and dimensional power.' },

  { id: 'infinity-gauntlet', name: 'Infinity Gauntlet', rarity: 'mythic', icon: 'hand', source: 'MCU', flavor: 'Six primordial singularities. Complete control over existence.' },
  { id: 'darkhold', name: 'Darkhold', rarity: 'mythic', icon: 'pen-tool', source: 'MCU', flavor: 'The ultimate grimoire of dark chaos magic.' },
  { id: 'sword-of-totsuka', name: 'Sword of Totsuka', rarity: 'mythic', icon: 'swords', source: 'Naruto', flavor: 'An ethereal blade that seals anything into a genjutsu world.' },
  { id: 'poneglyphs', name: 'Poneglyphs', rarity: 'mythic', icon: 'puzzle', source: 'One Piece', flavor: 'Indestructible stone tablets holding the true history of the world.' },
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
    id: item.id,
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

export const DAILY_COLLECTIBLE_CAP = 5;

export function collectiblesEarnedOn(user, date) {
  const taskIds = new Set();
  const history = user?.collectibleHistory ?? {};
  for (const [taskId, days] of Object.entries(history)) {
    if (days?.[date]) taskIds.add(taskId);
  }
  const awards = user?.collectibleAwards ?? {};
  for (const [taskId, days] of Object.entries(awards)) {
    if (days?.[date]) taskIds.add(taskId);
  }
  return taskIds.size;
}

export function totalCollected(user) {
  const owned = collectiblesOf(user);
  return COLLECTIBLES.reduce((sum, item) => sum + (Number(owned[item.id]) > 0 ? 1 : 0), 0);
}

function withItem(record) {
  if (!record) return null;
  const item = collectibleById(record.itemId);
  if (!item) return record;
  return {
    id: item.id,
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
