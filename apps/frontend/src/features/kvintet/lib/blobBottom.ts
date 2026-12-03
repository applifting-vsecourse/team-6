import { blobatar } from "blobatar"

const cache = new Map<string, number>()

// Where the feet are when the shape cannot be read, as a fraction of the avatar box.
const FALLBACK = 0.8

/**
 * Where the body of a blobatar ends, as a fraction (0..1) of its square box. The shapes differ
 * per seed (a droplet reaches lower than a cloud), so a seat's shadow is set from this instead
 * of one fixed height. Read from the first path of the public SVG, in a 100 x 100 viewBox.
 */
export function blobBottom(seed: string): number {
  const cached = cache.get(seed)
  if (cached !== undefined) return cached
  const d = /<path[^>]*\sd=["']([^"']+)["']/.exec(blobatar(seed))?.[1]
  const ys = (d?.match(/-?\d*\.?\d+/g) ?? []).filter((_, i) => i % 2 === 1).map(Number)
  const bottom = ys.length ? Math.min(Math.max(...ys) / 100, 1) : FALLBACK
  cache.set(seed, bottom)
  return bottom
}
