import { KvintetDetails, OpenKvintet } from '@/modules/kvintet/domain/kvintet';
import { KvintetRepository } from '@/modules/kvintet/repositories/kvintet.repository';
import { KvintetService } from '@/modules/kvintet/services/kvintet.service';
import {
  emptyMatchProfile,
  MATCH_THRESHOLD,
  scoreKvintet,
  type MatchProfile,
  type MatchTag,
} from '@/modules/matching/matching';
import { ValidationFailedException } from '@/shared/errors/validation.pipe';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { mock, type MockProxy } from 'jest-mock-extended';

const matchProfile = (overrides: Partial<MatchProfile> = {}): MatchProfile => ({
  ...emptyMatchProfile(),
  ...overrides,
});

const member = (
  meetingFrequency: OpenKvintet['members'][number]['meetingFrequency'],
  match: MatchProfile = matchProfile(),
): OpenKvintet['members'][number] => ({
  position: 'Backend developer',
  meetingFrequency,
  teach: ['python'],
  learn: ['ux-design'],
  interests: ['startups'],
  match,
});

const kvintet = (
  members: OpenKvintet['members'],
  id = 'kvintet-1',
  categories = ['software-development'],
): OpenKvintet => ({
  id,
  title: 'Using AI at work',
  description: 'Prompts that actually help with everyday work.',
  categories,
  members,
});

const setup = (): {
  repository: MockProxy<KvintetRepository>;
  service: KvintetService;
} => {
  const repository = mock<KvintetRepository>();
  repository.findMatchProfile.mockResolvedValue(matchProfile());
  return { repository, service: new KvintetService(repository) };
};

const conflictCode = (error: unknown): unknown =>
  (error as ConflictException).getResponse() &&
  ((error as ConflictException).getResponse() as { code: string }).code;

describe('KvintetService.membership', () => {
  it.each([true, false])(
    'reports isMember=%s from the repository',
    async (isMember) => {
      const { repository, service } = setup();
      repository.isMember.mockResolvedValue(isMember);

      await expect(service.membership('u1')).resolves.toEqual({ isMember });
    },
  );
});

describe('KvintetService.feed', () => {
  it('answers 409 already_in_kvintet when the caller already has a kvintet', async () => {
    const { repository, service } = setup();
    repository.isMember.mockResolvedValue(true);

    const error = await service.feed('u1').catch((e) => e);

    expect(error).toBeInstanceOf(ConflictException);
    expect(conflictCode(error)).toBe('already_in_kvintet');
    expect(repository.findOpenKvintets).not.toHaveBeenCalled();
  });

  it('passes a known category on to the repository', async () => {
    const { repository, service } = setup();
    repository.isMember.mockResolvedValue(false);
    repository.categoryExists.mockResolvedValue(true);
    repository.findOpenKvintets.mockResolvedValue([]);

    await expect(service.feed('u1', 'languages')).resolves.toEqual({
      items: [],
      fallback: false,
    });

    expect(repository.categoryExists).toHaveBeenCalledWith('languages');
    expect(repository.findOpenKvintets).toHaveBeenCalledWith('languages');
  });

  it('rejects an unknown category as a validation error on category', async () => {
    const { repository, service } = setup();
    repository.isMember.mockResolvedValue(false);
    repository.categoryExists.mockResolvedValue(false);

    const error = await service.feed('u1', 'nope').catch((e) => e);

    expect(error).toBeInstanceOf(ValidationFailedException);
    expect(repository.findOpenKvintets).not.toHaveBeenCalled();
  });

  it('does not look the category up when none is given', async () => {
    const { repository, service } = setup();
    repository.isMember.mockResolvedValue(false);
    repository.findOpenKvintets.mockResolvedValue([]);

    await service.feed('u1');

    expect(repository.categoryExists).not.toHaveBeenCalled();
    expect(repository.findOpenKvintets).toHaveBeenCalledWith(undefined);
  });

  it('reports a meeting frequency only when every member agrees', async () => {
    const { repository, service } = setup();
    repository.isMember.mockResolvedValue(false);
    repository.findOpenKvintets.mockResolvedValue([
      kvintet([member('BIWEEKLY'), member('BIWEEKLY')]),
      kvintet([member('BIWEEKLY'), member('WEEKLY')]),
      kvintet([member('BIWEEKLY'), member(null)]),
      kvintet([member(null)]),
    ]);

    const feed = await service.feed('u1');

    expect(feed.items.map((item) => item.meetingFrequency)).toEqual([
      'BIWEEKLY',
      null,
      null,
      null,
    ]);
  });

  it('reports an availability only when every member has it', async () => {
    const { repository, service } = setup();
    repository.isMember.mockResolvedValue(false);
    repository.findOpenKvintets.mockResolvedValue([
      kvintet([
        member(null, matchProfile({ evenings: true, weekdays: true })),
        member(null, matchProfile({ evenings: true, weekends: true })),
      ]),
    ]);

    const {
      items: [item],
    } = await service.feed('u1');

    expect(item.commonAvailability).toEqual({
      weekdays: false,
      weekends: false,
      mornings: false,
      afternoons: false,
      evenings: true,
    });
  });

  it('counts the members, sends the description and only role and tags for each member', async () => {
    const { repository, service } = setup();
    repository.isMember.mockResolvedValue(false);
    // A leaked field on the domain object must not reach the response.
    const leaky = { ...member('WEEKLY'), name: 'Jana', userId: 'u2' };
    repository.findOpenKvintets.mockResolvedValue([kvintet([leaky])]);

    const {
      items: [item],
    } = await service.feed('u1');

    // No `match` data and no score: only what the card shows.
    expect(item).toEqual({
      id: 'kvintet-1',
      title: 'Using AI at work',
      description: 'Prompts that actually help with everyday work.',
      categories: ['software-development'],
      cover: 'software-development',
      capacity: 5,
      memberCount: 1,
      meetingFrequency: 'WEEKLY',
      commonAvailability: {
        weekdays: false,
        weekends: false,
        mornings: false,
        afternoons: false,
        evenings: false,
      },
      members: [
        {
          position: 'Backend developer',
          teach: ['python'],
          learn: ['ux-design'],
          interests: ['startups'],
        },
      ],
      reasons: [],
      matches: false,
    });
  });

  describe('ranking', () => {
    const tag = (slug: string, kind: MatchTag['kind']): MatchTag => ({
      slug,
      kind,
      categories: ['data-ai'],
    });
    // Wants to learn three tags; the strong kvintet teaches all of them.
    const me = matchProfile({
      tags: [tag('python', 'LEARN'), tag('sql', 'LEARN'), tag('nlp', 'LEARN')],
      weekdays: true,
      evenings: true,
    });
    const teacher = matchProfile({
      tags: [tag('python', 'TEACH'), tag('sql', 'TEACH'), tag('nlp', 'TEACH')],
      weekdays: true,
      evenings: true,
    });
    const neutral = matchProfile();

    it('lists every kvintet by score, flags the matching ones and caps reasons at three', async () => {
      const { repository, service } = setup();
      repository.isMember.mockResolvedValue(false);
      repository.findMatchProfile.mockResolvedValue(me);
      // Newest first, as the repository lists them.
      repository.findOpenKvintets.mockResolvedValue([
        kvintet([member(null, neutral)], 'unrelated', ['leisure']),
        kvintet([member(null, teacher)], 'strong', ['data-ai']),
      ]);

      const feed = await service.feed('u1');

      expect(feed.fallback).toBe(false);
      expect(feed.items.map(({ id, matches }) => [id, matches])).toEqual([
        ['strong', true],
        ['unrelated', false],
      ]);
      expect(feed.items[0].reasons).toHaveLength(3);
      expect(repository.findMatchProfile).toHaveBeenCalledWith('u1');
    });

    it('counts a kvintet scoring exactly the threshold as matching', async () => {
      const { repository, service } = setup();
      repository.isMember.mockResolvedValue(false);
      // One TEACH tag in the topic (a quarter of the topic weight) on top of all-neutral criteria.
      const teacherOfPython = matchProfile({ tags: [tag('python', 'TEACH')] });
      repository.findMatchProfile.mockResolvedValue(teacherOfPython);
      const boundary = kvintet([member(null, neutral)], 'boundary', [
        'data-ai',
      ]);
      const below = kvintet([member(null, neutral)], 'below', ['leisure']);
      repository.findOpenKvintets.mockResolvedValue([boundary, below]);
      // Guard the fixture: it must land on the threshold itself, not near it.
      expect(
        scoreKvintet(teacherOfPython, {
          categories: boundary.categories,
          members: [neutral],
        }).score,
      ).toBe(MATCH_THRESHOLD);

      const feed = await service.feed('u1');

      expect(feed.fallback).toBe(false);
      expect(feed.items.map(({ id, matches }) => [id, matches])).toEqual([
        ['boundary', true],
        ['below', false],
      ]);
    });

    it('records the whole ranked list with scores, and still answers when recording fails', async () => {
      const { repository, service } = setup();
      repository.isMember.mockResolvedValue(false);
      repository.findMatchProfile.mockResolvedValue(me);
      repository.findOpenKvintets.mockResolvedValue([
        kvintet([member(null, neutral)], 'unrelated', ['leisure']),
        kvintet([member(null, teacher)], 'strong', ['data-ai']),
      ]);

      await service.feed('u1');

      expect(repository.recordFeedSnapshot).toHaveBeenCalledWith('u1', false, [
        { kvintetId: 'strong', score: expect.any(Number) as number },
        { kvintetId: 'unrelated', score: expect.any(Number) as number },
      ]);

      repository.recordFeedSnapshot.mockRejectedValue(new Error('db down'));
      await expect(service.feed('u1')).resolves.toMatchObject({
        items: [{ id: 'strong' }, { id: 'unrelated' }],
      });
    });

    it('flags the feed as fallback when none reaches the threshold', async () => {
      const { repository, service } = setup();
      repository.isMember.mockResolvedValue(false);
      repository.findMatchProfile.mockResolvedValue(me);
      // Same days only: better than neutral, still below the threshold.
      const timeOnly = matchProfile({ weekdays: true });
      repository.findOpenKvintets.mockResolvedValue([
        kvintet([member(null, neutral)], 'newer', ['leisure']),
        kvintet([member(null, neutral)], 'older', ['leisure']),
        kvintet([member(null, timeOnly)], 'same-time', ['leisure']),
      ]);

      const feed = await service.feed('u1');

      expect(feed.fallback).toBe(true);
      // Best first; equal scores keep the repository's newest-first order.
      expect(feed.items.map((item) => item.id)).toEqual([
        'same-time',
        'newer',
        'older',
      ]);
      expect(feed.items.some((item) => item.matches)).toBe(false);
    });
  });
});

describe('KvintetService.formingPreview', () => {
  it('asks for the three newest, ranks nothing and records nothing', async () => {
    const { repository, service } = setup();
    repository.findOpenKvintets.mockResolvedValue([]);

    await expect(service.formingPreview()).resolves.toEqual({ items: [] });

    expect(repository.findOpenKvintets).toHaveBeenCalledWith(undefined, 3);
    expect(repository.findMatchProfile).not.toHaveBeenCalled();
    expect(repository.recordFeedSnapshot).not.toHaveBeenCalled();
  });

  it('shows a role per member and never their tags, nor reasons', async () => {
    const { repository, service } = setup();
    repository.findOpenKvintets.mockResolvedValue([
      kvintet([member('WEEKLY'), member('WEEKLY')]),
    ]);

    const { items } = await service.formingPreview();

    expect(items[0]).toMatchObject({
      id: 'kvintet-1',
      title: 'Using AI at work',
      cover: 'software-development',
      capacity: 5,
      memberCount: 2,
      meetingFrequency: 'WEEKLY',
      members: [
        { position: 'Backend developer' },
        { position: 'Backend developer' },
      ],
    });
    expect(JSON.stringify(items)).not.toMatch(
      /python|ux-design|startups|reasons/,
    );
  });
});

describe('KvintetService.start', () => {
  const input = {
    title: 'Topic',
    categorySlugs: ['leisure'],
    description: 'Prompts that actually help with everyday work.',
  };

  it('returns the new kvintet id', async () => {
    const { repository, service } = setup();
    repository.start.mockResolvedValue({ result: 'started', id: 'k1' });

    await expect(service.start('u1', input)).resolves.toEqual({ id: 'k1' });
  });

  it('rejects an unknown category as a validation error on categorySlugs', async () => {
    const { repository, service } = setup();
    repository.start.mockResolvedValue({ result: 'unknown_category' });

    const error = await service.start('u1', input).catch((e) => e);

    expect(error).toBeInstanceOf(ValidationFailedException);
    expect(error.errors).toEqual([{ field: 'categorySlugs', code: 'isIn' }]);
  });

  it('answers 409 already_in_kvintet when the caller already has a kvintet', async () => {
    const { repository, service } = setup();
    repository.start.mockResolvedValue({ result: 'already_member' });

    const error = await service.start('u1', input).catch((e) => e);

    expect(conflictCode(error)).toBe('already_in_kvintet');
  });
});

describe('KvintetService.join', () => {
  it('resolves when the caller joined', async () => {
    const { repository, service } = setup();
    repository.join.mockResolvedValue('joined');

    await expect(service.join('u1', 'k1')).resolves.toBeUndefined();
  });

  it('answers 404 when the kvintet is gone', async () => {
    const { repository, service } = setup();
    repository.join.mockResolvedValue('not_found');

    await expect(service.join('u1', 'k1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it.each([
    ['not_open', 'kvintet_not_open'],
    ['already_member', 'already_in_kvintet'],
  ] as const)('answers 409 %s with its own code', async (outcome, code) => {
    const { repository, service } = setup();
    repository.join.mockResolvedValue(outcome);

    const error = await service.join('u1', 'k1').catch((e) => e);

    expect(error).toBeInstanceOf(ConflictException);
    expect(conflictCode(error)).toBe(code);
  });
});

describe('KvintetService.getMyKvintet', () => {
  const mockDetails: KvintetDetails = {
    id: 'k1',
    title: 'AI v práci',
    description: 'Sdílíme prompty, které nám šetří čas.',
    cover: 'data-ai',
    status: 'FORMING',
    createdAt: new Date('2026-10-21T10:00:00Z'),
    activatedAt: null,
    commonPreferences: {
      city: 'Praha',
      meetingFrequency: 'BIWEEKLY',
      weekdays: true,
      weekends: false,
      mornings: false,
      afternoons: false,
      evenings: true,
    },
    capacity: 5,
    openSeatsCount: 1,
    members: [
      {
        userId: 'u1',
        name: 'Jana Nováková',
        username: 'jana',
        role: 'Marketingová specialistka',
        teachTags: ['Excel'],
        learnTags: ['Python'],
        interestTags: ['Turistika'],
        hasVoted: false,
        isCurrentUser: true,
      },
    ],
    voteStatus: {
      isOpen: true,
      minMembers: 3,
      canVote: true,
      userHasVoted: false,
      votedCount: 3,
      totalCount: 4,
    },
    beginsSeen: false,
  };

  it('returns kvintet details if caller is a member', async (): Promise<void> => {
    const { repository, service } = setup();
    repository.findKvintetDetailsByUserId.mockResolvedValue(mockDetails);

    const result = await service.getMyKvintet('u1');

    expect(result).toEqual(mockDetails);
    expect(repository.findKvintetDetailsByUserId).toHaveBeenCalledWith('u1');
  });

  it('answers null if caller has no kvintet', async (): Promise<void> => {
    const { repository, service } = setup();
    repository.findKvintetDetailsByUserId.mockResolvedValue(null);

    await expect(service.getMyKvintet('u1')).resolves.toBeNull();
  });
});

describe('KvintetService.vote', () => {
  const mockDetails: KvintetDetails = {
    id: 'k1',
    title: 'AI v práci',
    description: 'Sdílíme prompty, které nám šetří čas.',
    cover: 'data-ai',
    status: 'FORMING',
    createdAt: new Date('2026-10-21T10:00:00Z'),
    activatedAt: null,
    commonPreferences: {
      city: 'Praha',
      meetingFrequency: 'BIWEEKLY',
      weekdays: true,
      weekends: false,
      mornings: false,
      afternoons: false,
      evenings: true,
    },
    capacity: 5,
    openSeatsCount: 1,
    members: [],
    voteStatus: {
      isOpen: true,
      minMembers: 3,
      canVote: true,
      userHasVoted: false,
      votedCount: 3,
      totalCount: 4,
    },
    beginsSeen: false,
  };

  it('casts vote and returns updated details', async (): Promise<void> => {
    const { repository, service } = setup();
    repository.findMembership.mockResolvedValue({
      kvintetId: 'k1',
      userId: 'u1',
      joinedAt: new Date(),
      kvintet: {} as never,
    });
    repository.vote.mockResolvedValue('voted');
    repository.findKvintetDetailsByUserId.mockResolvedValue({
      ...mockDetails,
      voteStatus: {
        ...mockDetails.voteStatus,
        votedCount: 4,
        userHasVoted: true,
      },
    });

    const result = await service.vote('u1');

    expect(repository.vote).toHaveBeenCalledWith('k1', 'u1');
    expect(result.voteStatus.votedCount).toBe(4);
  });

  it('throws 403 Forbidden if user is not in a kvintet', async (): Promise<void> => {
    const { repository, service } = setup();
    repository.findMembership.mockResolvedValue(null);

    await expect(service.vote('u1')).rejects.toThrow(ForbiddenException);
  });

  it('throws 404 if kvintet details disappear after vote', async (): Promise<void> => {
    const { repository, service } = setup();
    repository.findMembership.mockResolvedValue({
      kvintetId: 'k1',
      userId: 'u1',
      joinedAt: new Date(),
      kvintet: {} as never,
    });
    repository.vote.mockResolvedValue('voted');
    repository.findKvintetDetailsByUserId.mockResolvedValue(null);

    await expect(service.vote('u1')).rejects.toThrow(NotFoundException);
  });

  it.each([
    ['not_voting', 409, 'voting_not_open'],
    ['already_voted', 409, 'already_voted'],
    ['not_member', 403, 'forbidden'],
  ] as const)('answers %s with %i %s', async (outcome, status, code) => {
    const { repository, service } = setup();
    repository.findMembership.mockResolvedValue({
      kvintetId: 'k1',
      userId: 'u1',
      joinedAt: new Date(),
      kvintet: {} as never,
    });
    repository.vote.mockResolvedValue(outcome);

    await expect(service.vote('u1')).rejects.toMatchObject({
      status,
      response: { code },
    });
    expect(repository.findKvintetDetailsByUserId).not.toHaveBeenCalled();
  });

  it('throws 404 if the kvintet is gone', async (): Promise<void> => {
    const { repository, service } = setup();
    repository.findMembership.mockResolvedValue({
      kvintetId: 'k1',
      userId: 'u1',
      joinedAt: new Date(),
      kvintet: {} as never,
    });
    repository.vote.mockResolvedValue('not_found');

    await expect(service.vote('u1')).rejects.toThrow(NotFoundException);
  });
});

describe('KvintetService.leave', () => {
  it('removes member from kvintet', async (): Promise<void> => {
    const { repository, service } = setup();
    repository.findMembership.mockResolvedValue({
      kvintetId: 'k1',
      userId: 'u1',
      joinedAt: new Date(),
      kvintet: {} as never,
    });
    repository.leave.mockResolvedValue('left');

    const result = await service.leave('u1');

    expect(repository.leave).toHaveBeenCalledWith('k1', 'u1');
    expect(result).toEqual({ success: true });
  });

  it('throws 403 Forbidden if caller has no kvintet', async (): Promise<void> => {
    const { repository, service } = setup();
    repository.findMembership.mockResolvedValue(null);

    await expect(service.leave('u1')).rejects.toThrow(ForbiddenException);
  });

  it.each([
    ['not_found', NotFoundException],
    ['not_member', ForbiddenException],
  ] as const)(
    'turns the outcome %s into an HTTP error',
    async (outcome, exception) => {
      const { repository, service } = setup();
      repository.findMembership.mockResolvedValue({
        kvintetId: 'k1',
        userId: 'u1',
        joinedAt: new Date(),
        kvintet: {} as never,
      });
      repository.leave.mockResolvedValue(outcome);

      await expect(service.leave('u1')).rejects.toThrow(exception);
    },
  );
});

describe('KvintetService.markBeginsSeen', () => {
  it('records the mark for the caller', async (): Promise<void> => {
    const { repository, service } = setup();
    repository.markBeginsSeen.mockResolvedValue(undefined);

    await service.markBeginsSeen('u1');

    expect(repository.markBeginsSeen).toHaveBeenCalledWith('u1');
  });
});
