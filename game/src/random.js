// random.js — a tiny deterministic PRNG (mulberry32), plus the helpers the game needs.
// Determinism keeps screenshots and replays identical, and lets a save remember its stream.

export function createRng(seed = 1) {
  let a = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int(n) {
      return n <= 0 ? 0 : Math.floor(next() * n);
    },
    chance(p) {
      return next() < p;
    },
    pick(list) {
      return list.length === 0 ? undefined : list[Math.min(list.length - 1, Math.floor(next() * list.length))];
    },
    range(lo, hi) {
      return lo + next() * (hi - lo);
    },
    get state() {
      return a >>> 0;
    },
    set state(value) {
      a = (value >>> 0) || 0x9e3779b9;
    },
  };
}

// Pick from a list of { weight } entries, or with a custom weight accessor.
export function weightedPick(rng, items, weightOf = (item) => item.weight) {
  let total = 0;
  for (const item of items) total += Math.max(0, weightOf(item));
  if (total <= 0) return items[0];
  let roll = rng.next() * total;
  for (const item of items) {
    roll -= Math.max(0, weightOf(item));
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}
