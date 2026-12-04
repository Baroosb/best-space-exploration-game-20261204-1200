// Deterministic seeded random — the same expanse every run, fair for every captain.
export function createRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export function randRange(rng, min, max) {
  return min + rng() * (max - min);
}
export function randPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
export function randInt(rng, min, max) {
  return Math.floor(randRange(rng, min, max + 1));
}
