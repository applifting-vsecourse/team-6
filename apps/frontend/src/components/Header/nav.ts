import { ROUTES } from "@/app/routes"

// Only routes that exist. "Kvintet" is the page of your own kvintet, so only members get it.
export const NAV_ITEMS = [
  { to: ROUTES.overview, labelKey: "nav.overview", isMemberOnly: false },
  { to: ROUTES.kvintet, labelKey: "nav.kvintet", isMemberOnly: true },
  { to: ROUTES.kvintetFeed, labelKey: "nav.kvintetFeed", isMemberOnly: false },
] as const

export const navItemsFor = (isMember: boolean) =>
  NAV_ITEMS.filter((item) => isMember || !item.isMemberOnly)

/** Nav items that are shown but cannot be used, mapped to the reason shown in a tooltip. */
export type NavDisabled = Partial<Record<(typeof NAV_ITEMS)[number]["to"], string>>

/**
 * What a phone gets for navigation: the hamburger menu, the bottom tab bar (rendered beside the
 * header), or nothing yet, while it is not known which.
 */
export type PhoneNav = "menu" | "tabBar" | "pending"
