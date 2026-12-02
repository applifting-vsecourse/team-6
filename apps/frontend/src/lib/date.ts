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
