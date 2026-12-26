import type { Place } from "@/features/venue/api/placeApi"
import type { Venue } from "@/features/venue/api/venueSchema"

export const testVenue: Venue = {
  id: "v1",
  name: "Café Lajka",
  type: "CAFE",
  features: "Big tables · Wi-Fi and sockets",
  openingHours: "8:00–22:00",
  website: null,
  address: "Sokolovská 87, Praha 8 – Karlín",
  latitude: 50.0921,
  longitude: 14.4507,
  nearestStop: "4 min from Křižíkova",
  offer: "−15 % on drinks",
  conditions: null,
  photoVersion: null,
}

export const testPlace = (over: Partial<Place> = {}): Place => ({
  id: 3,
  status: "VOTING",
  startsAt: "2026-10-29T17:00:00.000Z",
  createdAt: "2026-10-22T16:31:00.000Z",
  venue: testVenue,
  suggestedBy: { name: "Petr", isMe: false },
  worksCount: 2,
  elsewhereCount: 0,
  myVote: null,
  canVote: true,
  isDiscountOpen: false,
  memberCount: 5,
  votesNeeded: 3,
  ...over,
})
