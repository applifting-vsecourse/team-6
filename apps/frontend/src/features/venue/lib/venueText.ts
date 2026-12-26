import type { Venue } from "@/features/venue/api/venueSchema"

/** What a small card draws; a form being typed has this before the venue exists. */
export type VenueLook = Pick<Venue, "name" | "address" | "nearestStop" | "offer"> & {
  photoUrl: string | null
}

/** "Sokolovská 87, Praha 8 – Karlín" is the street "Sokolovská 87" in the area "Karlín". */
export function splitAddress(address: string) {
  const [street = "", ...rest] = address.split(",").map((part) => part.trim())
  const last = rest.at(-1) ?? ""
  const area = last.split(/\s[–-]\s/).at(-1) ?? ""
  return { street, area }
}

/** "Karlín · Sokolovská 87 · 4 min from Křižíkova" */
export function placeLine({ address, nearestStop }: Pick<Venue, "address" | "nearestStop">) {
  const { street, area } = splitAddress(address)
  return [area, street, nearestStop].filter(Boolean).join(" · ")
}

export const MAX_FEATURES = 3

export const featurePoints = (features: string | null) =>
  (features ?? "")
    .split("·")
    .map((point) => point.trim())
    .filter(Boolean)

export const mapsUrl = ({ name, address }: Pick<Venue, "name" | "address">) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${address}`)}`

/** Admins type "cafelajka.cz"; a link needs the scheme. */
export const websiteUrl = (website: string) =>
  /^https?:\/\//i.test(website) ? website : `https://${website}`
