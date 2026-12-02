export const POLL_MIN_OPTIONS = 2;
export const POLL_MAX_OPTIONS = 5;

/** Prefix of the SYSTEM line written when a poll closes; the rest is the chosen date as ISO 8601. A code, not text. */
export const POLL_CLOSED_PREFIX = 'poll_closed:';

export type PollOption = {
  id: number;
  startsAt: Date;
  voterIds: string[];
};

export type Poll = {
  id: number;
  status: 'OPEN' | 'CLOSED';
  createdBy: string | null;
  /** False once the creator left the kvintet (or deleted their account). */
  creatorIsMember: boolean;
  createdAt: Date;
  chosenStartsAt: Date | null;
  options: PollOption[];
  memberCount: number;
  /** Members who ticked at least one option. */
  votedCount: number;
};

type Denied = { result: 'not_member' } | { result: 'not_active' };

export type CreatePollOutcome =
  Denied | { result: 'already_open' } | { result: 'created'; pollId: number };

export type VotePollOutcome =
  | Denied
  | { result: 'not_found' }
  | { result: 'closed' }
  | { result: 'invalid_option' }
  | { result: 'voted' };

export type ClosePollOutcome =
  | Denied
  | { result: 'not_found' }
  | { result: 'closed' }
  | { result: 'forbidden' }
  | { result: 'no_votes' }
  | { result: 'invalid_option' }
  | { result: 'not_leading' }
  | { result: 'done' };
