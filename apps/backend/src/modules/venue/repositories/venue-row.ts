import type { Prisma } from '@/generated/prisma/client';
import { Partnership, Venue } from '@/modules/venue/domain/venue';

/** Everything a member may see plus the dates that decide whether the venue is shown at all. */
export const venueSelect = {
  id: true,
  name: true,
  type: true,
  features: true,
  openingHours: true,
  website: true,
  address: true,
  latitude: true,
  longitude: true,
  nearestStop: true,
  offer: true,
  conditions: true,
  paused: true,
  endedAt: true,
  partnerFrom: true,
  partnerUntil: true,
  photo: { select: { updatedAt: true } },
} as const satisfies Prisma.PartnerVenueSelect;

export type VenueRow = Prisma.PartnerVenueGetPayload<{
  select: typeof venueSelect;
}>;

// A DATE column comes back as midnight UTC of that day.
const day = (date: Date | null): string | null =>
  date?.toISOString().slice(0, 10) ?? null;

export const toVenue = (row: VenueRow): Venue => ({
  id: row.id,
  name: row.name,
  type: row.type,
  features: row.features,
  openingHours: row.openingHours,
  website: row.website,
  address: row.address,
  latitude: row.latitude,
  longitude: row.longitude,
  nearestStop: row.nearestStop,
  offer: row.offer,
  conditions: row.conditions,
  photoVersion: row.photo ? String(row.photo.updatedAt.getTime()) : null,
});

export const toPartnership = (row: VenueRow): Partnership => ({
  partnerFrom: day(row.partnerFrom),
  partnerUntil: day(row.partnerUntil),
  paused: row.paused,
  endedAt: row.endedAt,
});
