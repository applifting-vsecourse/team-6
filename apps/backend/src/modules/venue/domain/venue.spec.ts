import {
  MemberPlace,
  missingLocation,
  pickVenue,
  pragueDay,
  pragueMonthStart,
  venueStatus,
} from './venue';

const running = {
  partnerFrom: null,
  partnerUntil: null,
  paused: false,
  endedAt: null,
};
const now = new Date('2026-12-15T12:00:00Z');

describe('Prague days', () => {
  it('turns over at midnight in Prague, not in UTC', () => {
    expect(pragueDay(new Date('2026-10-29T22:59:00Z'))).toBe('2026-10-29');
    expect(pragueDay(new Date('2026-10-29T23:01:00Z'))).toBe('2026-10-30');
  });

  it('starts a month at midnight in winter and in summer time', () => {
    expect(pragueMonthStart(now)).toEqual(new Date('2026-11-30T23:00:00Z'));
    expect(pragueMonthStart(new Date('2026-07-15T12:00:00Z'))).toEqual(
      new Date('2026-06-30T22:00:00Z'),
    );
  });
});

describe('venueStatus', () => {
  it.each([
    ['ACTIVE', running],
    ['ACTIVE', { ...running, partnerUntil: '2026-12-15' }],
    ['ACTIVE', { ...running, partnerFrom: '2026-12-15' }],
    ['ENDED', { ...running, partnerUntil: '2026-12-14' }],
    ['ENDED', { ...running, paused: true, endedAt: now }],
    ['SCHEDULED', { ...running, partnerFrom: '2026-12-16' }],
    ['PAUSED', { ...running, paused: true, partnerFrom: '2026-12-16' }],
  ])('is %s for %o', (status, partnership) => {
    expect(venueStatus(partnership, now)).toBe(status);
  });
});

describe('pickVenue', () => {
  const member = (over: Partial<MemberPlace> = {}): MemberPlace => ({
    latitude: 50.08,
    longitude: 14.42,
    radiusKm: 5,
    ...over,
  });
  const near = { id: 'near', latitude: 50.081, longitude: 14.421 };
  const further = { id: 'further', latitude: 50.1, longitude: 14.45 };
  const brno = { id: 'brno', latitude: 49.195, longitude: 16.608 };

  it('takes the one closest to the middle of the group', () => {
    expect(pickVenue([further, brno, near], [member(), member()])).toBe(near);
  });

  it('leaves out a venue too far for even one member', () => {
    expect(pickVenue([further], [member(), member()])).toBe(further);
    expect(
      pickVenue([further], [member(), member({ radiusKm: 1 })]),
    ).toBeNull();
  });

  it('suggests nothing when a member has no place, or there are no members', () => {
    expect(
      pickVenue([near], [member(), member({ latitude: null })]),
    ).toBeNull();
    expect(pickVenue([near], [])).toBeNull();
  });
});

describe('missingLocation', () => {
  const at = (userId: string): MemberPlace & { userId: string } => ({
    userId,
    latitude: 50.08,
    longitude: 14.42,
    radiusKm: 5,
  });
  const nowhere = (userId: string): MemberPlace & { userId: string } => ({
    userId,
    latitude: null,
    longitude: null,
    radiusKm: 25,
  });
  const near = { id: 'near', latitude: 50.081, longitude: 14.421 };
  const brno = { id: 'brno', latitude: 49.195, longitude: 16.608 };

  it.each([
    ['nobody lacks one', [at('a'), at('b')], null],
    ['the caller lacks one', [nowhere('a'), nowhere('b')], 'me'],
    ['only someone else does', [at('a'), nowhere('b')], 'others'],
  ])('when %s', (_when, members, expected) => {
    expect(missingLocation([near], members, 'a')).toBe(expected);
  });

  it('asks for nothing when no partner would suit the others anyway', () => {
    expect(missingLocation([], [nowhere('a')], 'a')).toBeNull();
    expect(missingLocation([brno], [at('a'), nowhere('b')], 'b')).toBeNull();
  });
});
