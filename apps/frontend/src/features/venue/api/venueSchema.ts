import { z } from "zod"

import { env } from "@/config/env"

export const VENUE_TYPES = ["CAFE", "COWORKING", "RESTAURANT", "OTHER"] as const
export type VenueType = (typeof VENUE_TYPES)[number]

/** What a member sees of a venue; the admin's schema adds the partnership. */
export const venueSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(VENUE_TYPES),
  features: z.string().nullable(),
  openingHours: z.string().nullable(),
  website: z.string().nullable(),
  address: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  nearestStop: z.string().nullable(),
  offer: z.string(),
  conditions: z.string().nullable(),
  photoVersion: z.string().nullable(),
})

export type Venue = z.infer<typeof venueSchema>

/** The photo's address, or null when the cup stands in for it. The version makes it cacheable. */
export const venuePhotoUrl = ({ id, photoVersion }: Pick<Venue, "id" | "photoVersion">) =>
  photoVersion ? `${env.VITE_API_URL}/venues/${id}/photo?v=${photoVersion}` : null
