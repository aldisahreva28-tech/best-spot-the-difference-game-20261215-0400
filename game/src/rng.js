// Deterministic helpers shared by the scene painters and the game state.
// Every picture is drawn from a fixed seed, so the two panels of a scene are
// pixel-identical except where a difference deliberately changes them, and a
// screenshot taken today matches one taken tomorrow.

/** Mulberry32: a tiny seeded generator with a full 32-bit period. */
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [low, high) from the seeded stream. */
export function range(rng, low, high) {
  return low + rng() * (high - low);
}

/** An integer in [low, high] inclusive from the seeded stream. */
export function intRange(rng, low, high) {
  return low + Math.floor(rng() * (high - low + 1));
}

/** Pick one entry of a list from the seeded stream. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Smooth 0..1 easing used for ring pops, overlays and the hint pulse. */
export function easeOutCubic(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

export function easeOutBack(t) {
  const c = 1.70158;
  const u = clamp(t, 0, 1) - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}

/** Squared distance, for click hit-testing without a square root. */
export function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

/** Format a count of seconds as m:ss for the HUD clock. */
export function formatClock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return minutes + ":" + String(rest).padStart(2, "0");
}
