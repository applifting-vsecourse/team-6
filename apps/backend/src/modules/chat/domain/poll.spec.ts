import { anyoneCanCloseAt, canClosePoll, type Poll } from './poll';

const createdAt = new Date('2026-12-01T10:00:00.000Z');
const poll: Poll = {
  id: 1,
  status: 'OPEN',
  createdBy: 'creator',
  creatorIsMember: true,
  createdAt,
  chosenStartsAt: null,
  options: [],
  memberCount: 5,
  votedCount: 0,
};
const after = (ms: number): Date => new Date(createdAt.getTime() + ms);
const THREE_DAYS = 3 * 86_400_000;

describe('canClosePoll', () => {
  it('lets the creator close at once', () => {
    expect(canClosePoll(poll, 'creator', createdAt)).toBe(true);
  });

  it('lets anyone close once the creator has left', () => {
    expect(
      canClosePoll({ ...poll, creatorIsMember: false }, 'other', createdAt),
    ).toBe(true);
  });

  // Issue #243: a creator who goes quiet must not block the poll for good.
  it('lets another member close from exactly three days on', () => {
    expect(anyoneCanCloseAt(poll)).toEqual(after(THREE_DAYS));
    expect(canClosePoll(poll, 'other', after(THREE_DAYS - 1))).toBe(false);
    expect(canClosePoll(poll, 'other', after(THREE_DAYS))).toBe(true);
  });
});
