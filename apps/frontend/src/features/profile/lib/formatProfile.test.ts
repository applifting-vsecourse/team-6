import type { TFunction } from "i18next"
import { describe, expect, it } from "vitest"

import { makeProfile } from "@/test/fixtures"

import { formatDays, formatPlace, formatTimes } from "./formatProfile"

describe("formatProfile", () => {
  const tMock = ((key: string, options?: { count?: number }) => {
    const translations: Record<string, string> = {
      "profile.when.allDays": "All days",
      "onboarding.days.weekdays": "Weekdays",
      "onboarding.days.weekends": "Weekends",
      "onboarding.time.mornings": "Mornings",
      "onboarding.time.afternoons": "Afternoons",
      "onboarding.time.evenings": "Evenings",
    }
    if (key === "profile.withinRadius") return `within ${options?.count ?? 0} km`
    return translations[key] ?? key
  }) as unknown as TFunction
  const none = makeProfile({
    weekdays: false,
    weekends: false,
    mornings: false,
    afternoons: false,
    evenings: false,
    cityName: null,
    radiusKm: null,
  })

  it("is empty when nothing is set, also without a profile", () => {
    for (const profile of [null, none]) {
      expect(formatDays(profile, tMock)).toBe("")
      expect(formatTimes(profile, tMock)).toBe("")
      expect(formatPlace(profile, tMock)).toBe("")
    }
  })

  it("names the days, with both as all days", () => {
    expect(formatDays({ ...none, weekdays: true }, tMock)).toBe("Weekdays")
    expect(formatDays({ ...none, weekends: true }, tMock)).toBe("Weekends")
    expect(formatDays({ ...none, weekdays: true, weekends: true }, tMock)).toBe("All days")
  })

  it("lists the times of day in order", () => {
    expect(formatTimes({ ...none, mornings: true, evenings: true }, tMock)).toBe(
      "Mornings, Evenings",
    )
  })

  it("shows the city with its radius, or just one of them", () => {
    expect(formatPlace({ ...none, cityName: "Brno", radiusKm: 15 }, tMock)).toBe(
      "Brno, within 15 km",
    )
    expect(formatPlace({ ...none, cityName: "Ostrava", radiusKm: 0 }, tMock)).toBe("Ostrava")
    expect(formatPlace({ ...none, radiusKm: 10 }, tMock)).toBe("within 10 km")
  })
})
