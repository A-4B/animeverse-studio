/**
 * Deterministic hashing used by demo mode so that sample output varies with
 * the creator's input while remaining fully reproducible between runs.
 */
export function stableHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export function pickDeterministic<T>(items: readonly T[], seed: number): T {
  if (items.length === 0) {
    throw new Error("pickDeterministic requires a non-empty list");
  }
  return items[seed % items.length] as T;
}

/** Deterministic shuffle-free rotation: returns `count` items starting at seed. */
export function rotateDeterministic<T>(items: readonly T[], seed: number, count: number): T[] {
  if (items.length === 0) return [];
  const total = Math.min(count, items.length);
  const out: T[] = [];
  for (let step = 0; step < total; step += 1) {
    out.push(items[(seed + step) % items.length] as T);
  }
  return out;
}
