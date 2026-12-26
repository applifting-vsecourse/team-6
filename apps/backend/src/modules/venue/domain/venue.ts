import { distanceKm } from '@/modules/matching/matching';

export const VENUE_TYPES = [
  'CAFE',
  'COWORKING',
  'RESTAURANT',
  'OTHER',
] as const;
export type VenueType = (typeof VENUE_TYPES)[number];

export const VENUE_STATUSES = [
  'ACTIVE',
  'SCHEDULED',
  'PAUSED',
  'ENDED',
] as const;
export type VenueStatus = (typeof VENUE_STATUSES)[number];

/** What a member may see of a venue. */
export type Venue = {
  id: string;
  name: string;
  type: VenueType;
  features: string | null;
  openingHours: string | null;
  website: string | null;
  address: string;
  latitude: number;
  longitude: number;
  nearestStop: string | null;
  offer: string;
  conditions: string | null;
  /** Changes with the picture, so its URL can be cached for good; null without one. */
  photoVersion: string | null;
};

/** Days are `YYYY-MM-DD` in Prague, both included. */
export type Partnership = {
  partnerFrom: string | null;
  partnerUntil: string | null;
  paused: boolean;
  endedAt: Date | null;
};

/** What the admin fills in. The partnership part never leaves the admin routes. */
export type VenueInput = Omit<Venue, 'id' | 'photoVersion'> &
  Omit<Partnership, 'endedAt'> & {
    monthlyFee: number | null;
    contactName: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    note: string | null;
  };

export type PartnerVenue = VenueInput & Venue & Partnership;

export type VenueNumbers = {
  suggested: number;
  chosen: number;
  discountsShown: number;
};

export const NO_NUMBERS: VenueNumbers = {
  suggested: 0,
  chosen: 0,
  discountsShown: 0,
};

// The pilot runs in Czechia: "the meeting day" and partnership days are days there, not in UTC.
const pragueDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Prague',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** `YYYY-MM-DD` in Prague; such strings compare in the order of the days. */
export const pragueDay = (date: Date): string => pragueDate.format(date);

/** The moment the current month began in Prague. */
export const pragueMonthStart = (now: Date): Date => {
  const first = `${pragueDay(now).slice(0, 7)}-01`;
  const summer = new Date(`${first}T00:00:00+02:00`);
  return pragueDay(summer) === first
    ? summer
    : new Date(`${first}T00:00:00+01:00`);
};

/** Computed when read: nothing runs on the day a partnership starts or ends. */
export const venueStatus = (
  { partnerFrom, partnerUntil, paused, endedAt }: Partnership,
  now: Date,
): VenueStatus => {
  const today = pragueDay(now);
  if (endedAt || (partnerUntil && partnerUntil < today)) return 'ENDED';
  if (paused) return 'PAUSED';
  return partnerFrom && partnerFrom > today ? 'SCHEDULED' : 'ACTIVE';
};

export type MemberPlace = {
  latitude: number | null;
  longitude: number | null;
  radiusKm: number | null;
};

type Located = MemberPlace & {
  latitude: number;
  longitude: number;
  radiusKm: number;
};

const isLocated = (member: MemberPlace): member is Located =>
  member.latitude !== null &&
  member.longitude !== null &&
  member.radiusKm !== null;

const mean = (values: number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * The one venue a kvintet is suggested: within the distance of every member, and of those the
 * closest to the middle of the group. Someone without a place makes it unknown, so none is.
 */
export const pickVenue = <
  T extends { id: string; latitude: number; longitude: number },
>(
  venues: T[],
  members: MemberPlace[],
): T | null => {
  const places = members.filter(isLocated);
  if (places.length === 0 || places.length < members.length) return null;

  const middle = {
    latitude: mean(places.map((place) => place.latitude)),
    longitude: mean(places.map((place) => place.longitude)),
  };
  const [closest] = venues
    .filter((venue) =>
      places.every((place) => distanceKm(place, venue) <= place.radiusKm),
    )
    .map((venue) => ({ venue, distance: distanceKm(middle, venue) }))
    .sort(
      (a, b) => a.distance - b.distance || a.venue.id.localeCompare(b.venue.id),
    );
  return closest?.venue ?? null;
};

export type MissingLocation = 'me' | 'others';

/**
 * Whose missing place stands between the kvintet and a tip; the caller comes first, because only
 * they can act on it. Null when everyone has one, or when no partner would suit the rest anyway.
 */
export const missingLocation = (
  venues: { id: string; latitude: number; longitude: number }[],
  members: (MemberPlace & { userId: string })[],
  userId: string,
): MissingLocation | null => {
  const missing = members.filter((member) => !isLocated(member));
  if (missing.length === 0) return null;
  const located = members.filter(isLocated);
  const couldHelp =
    located.length === 0
      ? venues.length > 0
      : pickVenue(venues, located) !== null;
  if (!couldHelp) return null;
  return missing.some((member) => member.userId === userId) ? 'me' : 'others';
};
