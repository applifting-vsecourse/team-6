import i18n from "@/i18n"

// Format through the active locale. Components should call `useTranslation()` so
// they re-render when the language changes.
export function formatDate(date: string | number | Date) {
  return new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date))
}

// "Tuesday, 20 October 2026" / "úterý 20. října 2026"
export function formatLongDate(date: string | number | Date) {
  return new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: "full" }).format(
    new Date(date),
  )
}

// "November 28, 2026" / "28. listopadu 2026"
export function formatCalendarDate(date: string | number | Date) {
  return new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: "long" }).format(
    new Date(date),
  )
}

// "6:02 PM" / "18:02"
export function formatTime(date: string | number | Date) {
  return new Intl.DateTimeFormat(i18n.resolvedLanguage, { timeStyle: "short" }).format(
    new Date(date),
  )
}

// "6:04:37 PM" / "18:04:37"
export function formatTimeWithSeconds(date: string | number | Date) {
  return new Intl.DateTimeFormat(i18n.resolvedLanguage, { timeStyle: "medium" }).format(
    new Date(date),
  )
}

// "December" / "prosinec"
export function formatMonth(date: string | number | Date) {
  return new Intl.DateTimeFormat(i18n.resolvedLanguage, { month: "long" }).format(new Date(date))
}

// "Python, SQL and Excel" / "Python, SQL a Excel"
export function formatList(items: string[]) {
  return new Intl.ListFormat(i18n.resolvedLanguage, { style: "long", type: "conjunction" }).format(
    items,
  )
}

export function formatNumber(value: number, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(i18n.resolvedLanguage, options).format(value)
}

// "7. listopadu" / "November 7"
export function formatDayAndMonth(date: string | number | Date) {
  return new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    day: "numeric",
    month: "long",
  }).format(new Date(date))
}

// "10 min. ago" / "před 10 min"; a week and older reads as the date.
export function formatRelative(date: string | number | Date, now = Date.now()) {
  const minutes = Math.floor((now - new Date(date).getTime()) / 60_000)
  if (minutes >= 7 * 24 * 60) return formatDayAndMonth(date)
  const format = new Intl.RelativeTimeFormat(i18n.resolvedLanguage, {
    numeric: "auto",
    style: "short",
  })
  // A clock a little ahead of ours still reads as "now".
  if (minutes < 1) return format.format(0, "second")
  if (minutes < 60) return format.format(-minutes, "minute")
  if (minutes < 24 * 60) return format.format(-Math.floor(minutes / 60), "hour")
  return format.format(-Math.floor(minutes / (24 * 60)), "day")
}

// "Thu 29 Oct · 18:00" / "čt 29. 10. · 18:00"
export function formatPollOption(date: string | number | Date) {
  return `${formatPollDay(date)} · ${formatTime(date)}`
}

// "Thu 29 Oct" / "čt 29. 10."
export function formatPollDay(date: string | number | Date) {
  return new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(date))
}

// "Oct" / "říj"
export function formatMonthShort(date: string | number | Date) {
  return new Intl.DateTimeFormat(i18n.resolvedLanguage, { month: "short" }).format(new Date(date))
}
