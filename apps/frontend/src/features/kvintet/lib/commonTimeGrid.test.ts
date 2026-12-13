import { describe, expect, it } from "vitest"

import type { CommonPreferences } from "@/features/kvintet/api/kvintetApi"
import { commonTimeGrid } from "@/features/kvintet/lib/commonTimeGrid"

const prefs = (overrides: Partial<CommonPreferences>): CommonPreferences => ({
  city: null,
  meetingFrequency: null,
  weekdays: false,
  weekends: false,
  mornings: false,
  afternoons: false,
  evenings: false,
  ...overrides,
})

describe("commonTimeGrid", () => {
  it("lights a cell only when its day and its part of the day are both common", () => {
    const grid = commonTimeGrid(prefs({ weekdays: true, afternoons: true, evenings: true }))

    expect(grid).toHaveLength(6)
    expect(grid.filter((cell) => cell.isCommon).map(({ day, part }) => [day, part])).toEqual([
      ["weekdays", "afternoons"],
      ["weekdays", "evenings"],
    ])
  })

  it("lists weekdays before weekends and mornings, afternoons, evenings in that order", () => {
    expect(commonTimeGrid(prefs({})).map(({ day, part }) => `${day}/${part}`)).toEqual([
      "weekdays/mornings",
      "weekdays/afternoons",
      "weekdays/evenings",
      "weekends/mornings",
      "weekends/afternoons",
      "weekends/evenings",
    ])
  })

  it("lights nothing when no day or no part of the day is common", () => {
    expect(commonTimeGrid(prefs({ weekdays: true })).some((cell) => cell.isCommon)).toBe(false)
    expect(commonTimeGrid(prefs({ evenings: true })).some((cell) => cell.isCommon)).toBe(false)
  })
})
