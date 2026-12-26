export const venueKeys = {
  all: ["venue"] as const,
  // The caller's own kvintet, as in chatKeys: a card of a kvintet they left must not be shown.
  whereToMeet: (kvintetId: string) => [...venueKeys.all, "where-to-meet", kvintetId] as const,
  place: (placeId: number) => [...venueKeys.all, "place", placeId] as const,
  admin: () => [...venueKeys.all, "admin"] as const,
  adminList: () => [...venueKeys.admin(), "list"] as const,
  adminDetail: (id: string) => [...venueKeys.admin(), "detail", id] as const,
}
