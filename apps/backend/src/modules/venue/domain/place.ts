import { MissingLocation, pragueDay, Venue } from './venue';

/** The date the newest closed poll settled. */
export type Meeting = {
  pollId: number;
  startsAt: Date;
  /** No earlier meeting of the kvintet has taken place. */
  isFirst: boolean;
};

export type PlaceState = 'VOTING' | 'AGREED' | 'DECLINED' | 'REPLACED';

export type Place = {
  id: number;
  kvintetId: string;
  pollId: number;
  status: PlaceState;
  startsAt: Date;
  createdAt: Date;
  venue: Venue;
  /** False once the venue is paused or its partnership ended. */
  isPartner: boolean;
  suggestedBy: { id: string; name: string } | null;
  votes: { userId: string; works: boolean }[];
  memberCount: number;
};

/** A majority of the current members: 3 of 5. */
export const votesNeeded = (memberCount: number): number =>
  Math.floor(memberCount / 2) + 1;

export const countVotes = (
  votes: { works: boolean }[],
): { works: number; elsewhere: number } => {
  const works = votes.filter((vote) => vote.works).length;
  return { works, elsewhere: votes.length - works };
};

export const decide = (
  votes: { works: boolean }[],
  memberCount: number,
): 'VOTING' | 'AGREED' | 'DECLINED' => {
  const { works, elsewhere } = countVotes(votes);
  const needed = votesNeeded(memberCount);
  if (works >= needed) return 'AGREED';
  return elsewhere >= needed ? 'DECLINED' : 'VOTING';
};

/** A meeting counts until its day is over, so the discount works all evening. */
export const isMeetingOver = (startsAt: Date, now: Date): boolean =>
  pragueDay(startsAt) < pragueDay(now);

export const isMeetingDay = (startsAt: Date, now: Date): boolean =>
  pragueDay(startsAt) === pragueDay(now);

export const canVoteOnPlace = (
  place: Pick<Place, 'status' | 'isPartner' | 'startsAt'>,
  now: Date,
): boolean =>
  place.status === 'VOTING' &&
  place.isPartner &&
  !isMeetingOver(place.startsAt, now);

/** The discount outlives a pause: it was promised to the group when it agreed. */
export const isDiscountOpen = (
  place: Pick<Place, 'status' | 'startsAt'>,
  now: Date,
): boolean => place.status === 'AGREED' && isMeetingDay(place.startsAt, now);

/** What the kvintet page shows under "Common time"; all empty means no card. */
export type WhereToMeet = {
  meeting: Meeting | null;
  /** The tip: a partner venue the group has not decided on yet. */
  venue: Venue | null;
  /** Someone hid the tip; `name` is null once they deleted their account. */
  hidden: { name: string | null } | null;
  place: Place | null;
  /** Why there is no tip, when a member's place on the map would bring one. */
  missingLocation: MissingLocation | null;
};

type Denied = { result: 'not_member' } | { result: 'not_active' };

export type SuggestOutcome =
  | Denied
  | { result: 'no_meeting' }
  | { result: 'not_available' }
  | { result: 'already_suggested' }
  | { result: 'created'; placeId: number };

export type VotePlaceOutcome =
  Denied | { result: 'not_found' } | { result: 'closed' } | { result: 'voted' };

export type HideOutcome =
  Denied | { result: 'no_meeting' } | { result: 'done' };
