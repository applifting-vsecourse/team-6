import i18n from "@/i18n"

import {
  formatDate,
  formatDayAndMonth,
  formatLongDate,
  formatNumber,
  formatRelative,
  formatTime,
} from "./date"

afterEach(() => i18n.changeLanguage("en"))

describe("locale formatting", () => {
  const date = "2026-10-18T14:05:00Z"

  it("formats dates and numbers with the active language", async () => {
    const english = { date: formatDate(date), number: formatNumber(1234.5) }
    await i18n.changeLanguage("cs")
    const czech = { date: formatDate(date), number: formatNumber(1234.5) }

    expect(english.number).toBe("1,234.5")
    expect(czech.number).toBe("1 234,5")
    expect(czech.date).not.toBe(english.date)
    expect(czech.date).toContain("2026")
  })

  it("writes the time of day without a date", () => {
    expect(formatTime(date)).toMatch(/^\d{1,2}:\d{2}/)
    expect(formatTime(date)).not.toContain("2026")
  })

  it("writes the long date in the active language", async () => {
    expect(formatLongDate("2026-10-20T12:00:00Z")).toBe("Tuesday, October 20, 2026")
    await i18n.changeLanguage("cs")
    expect(formatLongDate("2026-10-20T12:00:00Z")).toBe("úterý 20. října 2026")
  })

  it("formats day and month", async () => {
    const fixed = "2026-11-07T12:00:00Z"
    expect(formatDayAndMonth(fixed)).toBe("November 7")

    await i18n.changeLanguage("cs")
    expect(formatDayAndMonth(fixed)).toBe("7. listopadu")
  })
})

describe("formatRelative", () => {
  const now = Date.parse("2026-10-30T12:00:00Z")
  const ago = (minutes: number) => formatRelative(now - minutes * 60_000, now)

  it("counts minutes, hours and days back, and calls a clock ahead of ours 'now'", () => {
    expect(ago(0)).toBe("now")
    expect(ago(-5)).toBe("now")
    expect(ago(10)).toBe("10 min. ago")
    expect(ago(3 * 60)).toBe("3 hr. ago")
    expect(ago(24 * 60)).toBe("yesterday")
    expect(ago(3 * 24 * 60)).toBe("3 days ago")
  })

  it("reads as the date from a week back, in the active language", async () => {
    expect(ago(7 * 24 * 60)).toBe("October 23")
    await i18n.changeLanguage("cs")
    expect(ago(10)).toBe("před 10 min")
  })
})
