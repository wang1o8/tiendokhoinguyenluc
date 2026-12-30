export interface RngResult<T> {
  value: T;
  nextSeed: number;
}

/**
 * Normalize any numeric seed into a 32-bit unsigned integer.
 */
export function normalizeSeed(seed: number): number {
  const s = (Math.floor(seed) >>> 0);
  return s === 0 ? 0x6d2b79f5 : s;
}

/**
 * Deterministic Mulberry32 step returning [0, 1) and the updated seed.
 * Never calls Date.now() or Math.random().
 */
export function nextFloat(seed: number): RngResult<number> {
  let t = (normalizeSeed(seed) + 0x6d2b79f5) | 0;
  const nextSeed = t >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextSeed };
}

/**
 * Deterministic integer in [min, max] inclusive.
 */
export function nextInt(seed: number, min: number, max: number): RngResult<number> {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  const { value, nextSeed } = nextFloat(seed);
  if (lo >= hi) {
    return { value: lo, nextSeed };
  }
  return {
    value: lo + Math.floor(value * (hi - lo + 1)),
    nextSeed,
  };
}

/**
 * Deterministic float in [min, max].
 */
export function nextRangeFloat(seed: number, min: number, max: number): RngResult<number> {
  const { value, nextSeed } = nextFloat(seed);
  return {
    value: min + value * (max - min),
    nextSeed,
  };
}

/**
 * Deterministic percentage roll against pct in [0, 100].
 * Returns true if roll * 100 < pct.
 */
export function rollPercent(seed: number, pct: number): RngResult<boolean> {
  const { value, nextSeed } = nextFloat(seed);
  if (pct <= 0) return { value: false, nextSeed };
  if (pct >= 100) return { value: true, nextSeed };
  return {
    value: value * 100 < pct,
    nextSeed,
  };
}

/**
 * Weighted pick from pairs of [weight, item].
 */
export function weightedPick<T>(
  seed: number,
  entries: ReadonlyArray<readonly [number, T]>,
): RngResult<T> {
  let total = 0;
  for (const [w] of entries) {
    if (w > 0) total += w;
  }
  const { value, nextSeed } = nextFloat(seed);
  if (total <= 0) {
    return { value: entries[0][1], nextSeed };
  }
  let cursor = value * total;
  for (const [w, item] of entries) {
    if (w <= 0) continue;
    if (cursor < w) {
      return { value: item, nextSeed };
    }
    cursor -= w;
  }
  return { value: entries[entries.length - 1][1], nextSeed };
}

/**
 * Pick one element uniformly from a non-empty array.
 */
export function pickOne<T>(seed: number, items: ReadonlyArray<T>): RngResult<T> {
  const { value, nextSeed } = nextInt(seed, 0, items.length - 1);
  return { value: items[value], nextSeed };
}
