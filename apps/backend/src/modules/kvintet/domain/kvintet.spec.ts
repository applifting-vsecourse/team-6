import { coverOf, DEFAULT_COVER, isVotingOpen } from './kvintet';

describe('coverOf', () => {
  it('is the first category', () => {
    expect(coverOf(['data-ai', 'business'])).toBe('data-ai');
  });

  it('falls back to a fixed scene when there is no category', () => {
    expect(coverOf([])).toBe(DEFAULT_COVER);
  });
});

describe('isVotingOpen', () => {
  it.each([
    [1, false],
    [2, false],
    [3, true],
    [4, true],
    [5, false],
  ])('with %i members of a forming kvintet is %s', (members, expected) => {
    expect(isVotingOpen('FORMING', members)).toBe(expected);
  });

  it('is never open once the kvintet has started', () => {
    expect(isVotingOpen('ACTIVE', 3)).toBe(false);
  });
});
