import type { CommonPreferences } from "@/features/kvintet/api/kvintetApi"

export const GRID_DAYS = ["weekdays", "weekends"] as const
export const GRID_PARTS = ["mornings", "afternoons", "evenings"] as const

export type TimeCell = {
  day: (typeof GRID_DAYS)[number]
  part: (typeof GRID_PARTS)[number]
  isCommon: boolean
}

/**
 * The cells of the Common time grid, weekdays first. Availability is stored as independent
 * day and part-of-day flags, so a cell is common when both of its flags are: that is all the
 * data can say (a true per-slot overlap would need a data-model change).
 */
export function commonTimeGrid(prefs: CommonPreferences): TimeCell[] {
  return GRID_DAYS.flatMap((day) =>
    GRID_PARTS.map((part) => ({ day, part, isCommon: prefs[day] && prefs[part] })),
  )
}
