// Emberfall Vale — configuration: every tunable number lives here so the
// rest of the game reads like rules, not magic numbers.
export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 2560, height: 1760, tile: 64 };
export const DAY_SECONDS = 240; // one full day/night cycle, in real seconds
export const DAY_START = 0.08; // morning, just after dawn

// Fractions of the cycle: 0.00 dawn, 0.05-0.55 day, 0.55-0.65 dusk,
// 0.65-0.95 night, 0.95-1.00 the last dark hour before dawn.
export const PHASE = { dawnEnd: 0.05, dayEnd: 0.55, duskEnd: 0.65, nightEnd: 0.95 };

export const PLAYER = {
  radius: 20,
  speed: 215,
  maxHp: 100,
  maxHunger: 100,
  hungerDrainPerSecond: 100 / 360, // empty stomach after ~6 minutes
  starveDamagePerSecond: 2,
  attackRange: 120,
  attackDamage: 34,
  gatherRange: 96,
};

export const GATHER = {
  secondsPerHit: 0.9,
  treeHits: 3,
  rockHits: 3,
  bushHits: 2,
  woodPerHit: 2,
  stonePerHit: 2,
  berriesPerHit: 3,
  respawnSeconds: 45,
};

export const COSTS = {
  campfire: { wood: 5, stone: 3 },
  torch: { wood: 2 },
  shelter: { wood: 8, stone: 4 },
  cook: { berries: 1 }, // cooked at a campfire
};

export const FIRE = {
  campfireLightRadius: 270,
  campfireRepelRadius: 210, // wolves will not come closer than this
  torchLightRadius: 170,
  torchRepelRadius: 130,
  shelterHealRadius: 190,
  shelterHealPerSecond: 2,
  campfireHealPerSecond: 0.6,
};

export const WOLF = {
  radius: 18,
  speed: 105,
  hp: 68,
  attackDamage: 12,
  attackCooldown: 1.2,
  attackRange: 40,
  windupSeconds: 0.45, // crouch-and-growl telegraph before each lunge
  spawnInterval: 25,
};

export const FOOD = {
  cookedHunger: 35,
  cookedHeal: 6,
  rawHunger: 10,
};

export const WORLD_COUNTS = { trees: 48, rocks: 26, bushes: 24, flowers: 90, grass: 160 };
