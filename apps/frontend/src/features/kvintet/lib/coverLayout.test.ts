import { describe, expect, it } from "vitest"

import { coverLayout } from "./coverLayout"

describe("coverLayout", () => {
  it("scales to the full height and crops the sides evenly when narrow", () => {
    const { scale, scene } = coverLayout(200, 132)
    expect(scale).toBeCloseTo(0.66)
    // u0 = (320 - 200 / 0.66) / 2, the scene starts at -s * (90 + u0).
    expect(scene.left).toBeCloseTo(-0.66 * (90 + (320 - 200 / 0.66) / 2))
    expect(scene.top).toBeCloseTo(0)
  })

  it("shows the full width for 640x380", () => {
    const { scale, scene } = coverLayout(640, 380)
    expect(scale).toBeCloseTo(2)
    expect(scene.left).toBeCloseTo(-180)
    expect(scene.top).toBeCloseTo(-2 * Math.max(Math.min(4, 200 - 190), 188 - 190, 0))
  })

  it("uses the extra landscape on very wide covers", () => {
    const { scale, scene, seats } = coverLayout(520, 200)
    expect(scale).toBeCloseTo(200 / 184)
    expect(scene.left).toBeGreaterThan(-90 * scale)
    expect(seats).toHaveLength(5)
    expect(scene.top).toBeCloseTo(-4 * scale)
  })

  it("keeps all five seats inside a 358x160 card cover", () => {
    const { seats } = coverLayout(358, 160)
    for (const seat of seats) {
      expect(seat.x - seat.box / 2).toBeGreaterThanOrEqual(-1)
      expect(seat.x + seat.box / 2).toBeLessThanOrEqual(359)
    }
  })
})
