import {
  canVoteOnPlace,
  decide,
  isDiscountOpen,
  isMeetingOver,
  votesNeeded,
} from './place';

const votes = (works: number, elsewhere: number): { works: boolean }[] => [
  ...Array.from({ length: works }, () => ({ works: true })),
  ...Array.from({ length: elsewhere }, () => ({ works: false })),
];

describe('decide', () => {
  it('needs a majority of the members', () => {
    expect([5, 4, 3, 2].map(votesNeeded)).toEqual([3, 3, 2, 2]);
  });

  it.each([
    [2, 2, 5, 'VOTING'],
    [3, 0, 5, 'AGREED'],
    [1, 3, 5, 'DECLINED'],
    [2, 0, 3, 'AGREED'],
  ])('%i works, %i elsewhere of %i is %s', (works, elsewhere, of, expected) => {
    expect(decide(votes(works, elsewhere), of)).toBe(expected);
  });
});

describe('the meeting day', () => {
  const startsAt = new Date('2026-10-29T17:00:00Z');
  const lateThatDay = new Date('2026-10-29T22:30:00Z');
  const dayBefore = new Date('2026-10-28T17:00:00Z');
  const dayAfter = new Date('2026-10-29T23:30:00Z');

  it('lasts until midnight in Prague', () => {
    expect(isMeetingOver(startsAt, lateThatDay)).toBe(false);
    expect(isMeetingOver(startsAt, dayAfter)).toBe(true);
  });

  it('is the only day the discount works, and only once agreed', () => {
    const agreed = { status: 'AGREED' as const, startsAt };
    expect(isDiscountOpen(agreed, lateThatDay)).toBe(true);
    expect(isDiscountOpen(agreed, dayBefore)).toBe(false);
    expect(isDiscountOpen(agreed, dayAfter)).toBe(false);
    expect(isDiscountOpen({ status: 'VOTING', startsAt }, lateThatDay)).toBe(
      false,
    );
  });

  it('closes voting, as does a venue that is no longer a partner', () => {
    const open = { status: 'VOTING' as const, isPartner: true, startsAt };
    expect(canVoteOnPlace(open, dayBefore)).toBe(true);
    expect(canVoteOnPlace({ ...open, isPartner: false }, dayBefore)).toBe(
      false,
    );
    expect(canVoteOnPlace(open, dayAfter)).toBe(false);
  });
});
