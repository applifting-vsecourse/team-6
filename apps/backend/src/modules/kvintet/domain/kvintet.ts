import type {
  MatchProfile,
  MatchReason,
  MeetingFrequency,
} from '@/modules/matching/matching';

export const KVINTET_CAPACITY = 5;

/** Fewer people than this cannot vote to start. */
export const VOTE_MIN_MEMBERS = 3;

/**
 * Whether the members may vote to start now. The only place that knows the rule: the vote itself,
 * `GET /kvintets/mine` and the admin list all ask here, and the clients are told the answer.
 * A full kvintet starts by itself, so there is nothing to vote about.
 */
export const isVotingOpen = (
  status: KvintetStatusType,
  memberCount: number,
): boolean =>
  status === 'FORMING' &&
  memberCount >= VOTE_MIN_MEMBERS &&
  memberCount < KVINTET_CAPACITY;

/** The scene used when a kvintet has no category (should not happen; one bad row must not break the feed). */
export const DEFAULT_COVER = 'software-development';

/**
 * The cover scene of a kvintet is named after its first category (reference order, so it is
 * stable). A kvintet has 1-3 categories; an empty list falls back to `DEFAULT_COVER`.
 */
export const coverOf = (categorySlugs: string[]): string =>
  categorySlugs[0] ?? DEFAULT_COVER;

/** What the feed may know about a member: no name, e-mail or user id. */
export type MemberProfile = {
  position: string | null;
  meetingFrequency: MeetingFrequency | null;
  teach: string[];
  learn: string[];
  interests: string[];
};

export type OpenKvintet = {
  id: string;
  title: string;
  description: string;
  categories: string[];
  /** `match` is for ranking only and never leaves the server. */
  members: (MemberProfile & { match: MatchProfile })[];
};

/** Days and parts of the day that every member of a kvintet has picked. */
export type CommonAvailability = {
  weekdays: boolean;
  weekends: boolean;
  mornings: boolean;
  afternoons: boolean;
  evenings: boolean;
};

/** One kvintet as the feed lists it, ready for the response. */
export type FeedItem = {
  id: string;
  title: string;
  description: string;
  categories: string[];
  /** Category slug that names the cover scene (the first category). */
  cover: string;
  capacity: number;
  memberCount: number;
  /** Set only when every member picked the same meeting frequency. */
  meetingFrequency: MeetingFrequency | null;
  /** Only what every member picked; no location. */
  commonAvailability: CommonAvailability;
  members: Pick<MemberProfile, 'position' | 'teach' | 'learn' | 'interests'>[];
  /** Up to three reasons it suits the caller, strongest first. The score itself is never sent. */
  reasons: MatchReason[];
  /** It reaches the match threshold, so Home and the landing page may suggest it. */
  matches: boolean;
};

/**
 * What a signed-out visitor may see of a forming kvintet: title, categories, seats and a role per
 * member. Never the description, times or frequency (a lone member's would be theirs), tags or names.
 */
export type FormingPreviewItem = Pick<
  FeedItem,
  'id' | 'title' | 'categories' | 'cover' | 'capacity' | 'memberCount'
> & {
  members: Pick<MemberProfile, 'position'>[];
};

/** How many forming kvintets the landing page shows. */
export const FORMING_PREVIEW_COUNT = 3;

export type Feed = {
  items: FeedItem[];
  /** No open kvintet reaches the match threshold, so the suggestions pick from all of them. */
  fallback: boolean;
};

/** One open kvintet as the feed lists it, without the fields that depend on who is asking. */
export const toFeedItem = (
  kvintet: OpenKvintet,
): Omit<FeedItem, 'reasons' | 'matches'> => {
  const frequencies = new Set(
    kvintet.members.map((member) => member.meetingFrequency),
  );
  return {
    id: kvintet.id,
    title: kvintet.title,
    description: kvintet.description,
    categories: kvintet.categories,
    cover: coverOf(kvintet.categories),
    capacity: KVINTET_CAPACITY,
    memberCount: kvintet.members.length,
    // Only when every member agrees; null otherwise.
    meetingFrequency: frequencies.size === 1 ? [...frequencies][0] : null,
    commonAvailability: {
      weekdays: kvintet.members.every(({ match }) => match.weekdays),
      weekends: kvintet.members.every(({ match }) => match.weekends),
      mornings: kvintet.members.every(({ match }) => match.mornings),
      afternoons: kvintet.members.every(({ match }) => match.afternoons),
      evenings: kvintet.members.every(({ match }) => match.evenings),
    },
    members: kvintet.members.map((member) => ({
      position: member.position,
      teach: member.teach,
      learn: member.learn,
      interests: member.interests,
    })),
  };
};

/** How many reasons a feed item shows. */
export const FEED_REASONS = 3;

/** How many kvintets the onboarding preview lists; its count covers all of them. */
export const PREVIEW_ITEMS = 5;

/** The onboarding answers so far, saved or not: what the preview matches on. */
export type PreviewAnswers = Partial<
  Omit<MatchProfile, 'tags' | 'meetingFrequency'> & {
    teachTagIds: string[];
    learnTagIds: string[];
    interestTagIds: string[];
    meetingFrequency: MeetingFrequency | null;
  }
>;

/** A kvintet in the onboarding preview: of its members only their number and shared times. */
export type PreviewItem = Pick<
  FeedItem,
  | 'id'
  | 'title'
  | 'cover'
  | 'capacity'
  | 'memberCount'
  | 'meetingFrequency'
  | 'commonAvailability'
>;

export type Preview = {
  /** How many open kvintets fit these answers; all of them when `fallback`. */
  count: number;
  fallback: boolean;
  /** The best `PREVIEW_ITEMS` of them. */
  items: PreviewItem[];
};

/** One kvintet as a feed load ranked it. The score is internal data, never sent to a client. */
export type FeedSnapshotItem = { kvintetId: string; score: number };

/** How many feed loads are kept per user; older ones are pruned when a new one is written. */
export const FEED_SNAPSHOTS_KEPT = 50;

export type NewKvintet = {
  title: string;
  categorySlugs: string[];
  description: string;
};

export type StartOutcome =
  | { result: 'started'; id: string }
  | { result: 'unknown_category' }
  | { result: 'already_member' };

export type JoinOutcome =
  'joined' | 'not_found' | 'not_open' | 'already_member';

export type VoteOutcome =
  'voted' | 'not_found' | 'not_member' | 'not_voting' | 'already_voted';

export type LeaveOutcome = 'left' | 'not_found' | 'not_member';

export type KvintetStatusType = 'FORMING' | 'ACTIVE';

export interface KvintetMemberDetails {
  userId: string;
  name: string | null;
  /** Avatar seed; hidden like `name` until the kvintet is ACTIVE. */
  username: string | null;
  role: string | null;
  teachTags: string[];
  learnTags: string[];
  interestTags: string[];
  hasVoted: boolean;
  isCurrentUser: boolean;
}

export interface KvintetVoteStatus {
  /** Voting is open to the members (see `isVotingOpen`). */
  isOpen: boolean;
  /** How many members it takes for voting to open. */
  minMembers: number;
  /** Voting is open and the caller has not voted yet. */
  canVote: boolean;
  userHasVoted: boolean;
  votedCount: number;
  totalCount: number;
}

export interface CommonPreferences {
  city: string | null;
  meetingFrequency: MeetingFrequency | null;
  weekdays: boolean;
  weekends: boolean;
  mornings: boolean;
  afternoons: boolean;
  evenings: boolean;
}

export interface KvintetDetails {
  id: string;
  title: string;
  description: string;
  /** Category slug that names the cover scene (the first category). */
  cover: string;
  status: KvintetStatusType;
  createdAt: Date;
  activatedAt: Date | null;
  commonPreferences: CommonPreferences | null;
  capacity: number;
  openSeatsCount: number;
  members: KvintetMemberDetails[];
  voteStatus: KvintetVoteStatus;
  /** The caller has opened the "Kvintet begins" page (see `markBeginsSeen`). */
  beginsSeen: boolean;
}
