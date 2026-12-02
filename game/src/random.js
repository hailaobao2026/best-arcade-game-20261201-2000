// Seeded random numbers (mulberry32) so a screenshot staging can
// replay the exact same sky, and normal play gets a fresh seed from
// the clock. Nothing here touches Math.random after construction.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickWeighted(rng, weights) {
  const total = Object.values(weights).reduce((s, w) => s + w, 0);
  let roll = rng() * total;
  for (const [kind, weight] of Object.entries(weights)) {
    roll -= weight;
    if (roll <= 0) return kind;
  }
  return 'shard';
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}
