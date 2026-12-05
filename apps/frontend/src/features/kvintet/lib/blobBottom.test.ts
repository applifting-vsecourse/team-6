import { describe, expect, it } from "vitest"

import { blobBottom } from "./blobBottom"

describe("blobBottom", () => {
  it("is a fraction of the box and differs between shapes", () => {
    const bottoms = ["a", "b", "c", "d", "e", "f"].map(blobBottom)
    for (const bottom of bottoms) {
      expect(bottom).toBeGreaterThan(0.5)
      expect(bottom).toBeLessThanOrEqual(1)
    }
    expect(new Set(bottoms).size).toBeGreaterThan(1)
  })

  it("is the same for the same seed", () => {
    expect(blobBottom("k1-seat-0")).toBe(blobBottom("k1-seat-0"))
  })
})
