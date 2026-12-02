// NOVA HARVEST — tuning constants. One place for every number the
// game balances on, so a wave or a score value changes in one line.
export const WORLD_W = 960;
export const WORLD_H = 640;

export const SHIP = {
  w: 92,
  h: 26,
  y: WORLD_H - 72,
  speed: 560, // px per second, keyboard
  catchHalf: 56, // horizontal catch radius around the ship centre
  catchTop: 26, // how far above the ship deck an item may be caught
};

export const LIVES_START = 3;
export const LIVES_MAX = 3;
export const CATCHES_PER_WAVE = 12;

export const SCORE = {
  shard: 10,
  nova: 50,
  shield: 0,
};

export const COMBO = {
  perStep: 5, // every 5 consecutive catches raises the multiplier by 1
  maxMult: 5,
};

export const SPAWN = {
  startInterval: 0.95, // seconds between spawns on wave 1
  minInterval: 0.34,
  intervalPerWave: 0.055,
  // Chance of each falling kind, rolled per spawn (weights sum to 1).
  weights: { shard: 0.62, nova: 0.16, mine: 0.17, shield: 0.05 },
};

export const FALL = {
  shardBase: 150,
  novaBase: 235,
  mineBase: 185,
  shieldBase: 130,
  perWave: 0.13, // +13% fall speed per wave
  jitter: 0.25, // ±25% random speed variation
};

export const COLORS = {
  shard: '#3ae2ff',
  shardCore: '#d8fbff',
  nova: '#ffc93a',
  novaCore: '#fff6d8',
  mine: '#ff4d6d',
  mineCore: '#ffd6de',
  shield: '#5dff8f',
  shieldCore: '#e2ffe9',
  ship: '#8ef6ff',
  shipAccent: '#ff9de2',
  text: '#eaf6ff',
  dim: '#8fa3c8',
  danger: '#ff4d6d',
};
