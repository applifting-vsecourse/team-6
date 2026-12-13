import { OpenKvintet } from '@/modules/kvintet/domain/kvintet';
import { KvintetRepository } from '@/modules/kvintet/repositories/kvintet.repository';
import { KvintetService } from '@/modules/kvintet/services/kvintet.service';
import {
  emptyMatchProfile,
  type MatchProfile,
  type MatchTag,
} from '@/modules/matching/matching';
import { ConflictException } from '@nestjs/common';
import { mock, type MockProxy } from 'jest-mock-extended';

const matchProfile = (overrides: Partial<MatchProfile> = {}): MatchProfile => ({
  ...emptyMatchProfile(),
  ...overrides,
});

const tag = (kind: MatchTag['kind']): MatchTag => ({
  slug: 'python',
  kind,
  categories: ['software-development'],
});

const kvintet = (
  id: string,
  match: MatchProfile = matchProfile(),
  categories = ['software-development'],
): OpenKvintet => ({
  id,
  title: 'Using AI at work',
  description: 'Prompts that actually help with everyday work.',
  categories,
  members: [
    {
      position: 'Backend developer',
      meetingFrequency: 'WEEKLY',
      teach: ['python'],
      learn: [],
      interests: [],
      match,
    },
  ],
});

// Two kvintets teach what the caller wants to learn, one has nothing in common.
const open = (): OpenKvintet[] => [
  kvintet('fits-1', matchProfile({ tags: [tag('TEACH')] })),
  kvintet('other', matchProfile(), ['leisure']),
  kvintet('fits-2', matchProfile({ tags: [tag('TEACH')] })),
];

const setup = (
  me: MatchProfile,
  kvintets: OpenKvintet[],
): { repository: MockProxy<KvintetRepository>; service: KvintetService } => {
  const repository = mock<KvintetRepository>();
  repository.isMember.mockResolvedValue(false);
  repository.findMatchProfile.mockResolvedValue(me);
  repository.buildMatchProfile.mockResolvedValue(me);
  repository.findOpenKvintets.mockResolvedValue(kvintets);
  return { repository, service: new KvintetService(repository) };
};

describe('KvintetService.preview', () => {
  it.each([
    ['some kvintets match', matchProfile({ tags: [tag('LEARN')] }), 2, false],
    ['none reaches the threshold', matchProfile(), 3, true],
  ])(
    'counts the kvintets of the feed that fit when %s',
    async (_label, me, count, fallback) => {
      const { service } = setup(me, open());

      const preview = await service.preview('u1', {});
      const feed = await service.feed('u1');

      expect(preview.count).toBe(count);
      expect(preview.fallback).toBe(fallback);
      const suggested = feed.items.filter(
        (item) => feed.fallback || item.matches,
      );
      expect(suggested).toHaveLength(preview.count);
      expect(feed.items).toHaveLength(3);
      expect(feed.fallback).toBe(preview.fallback);
      expect(preview.items.map((item) => item.id)).toEqual(
        suggested.map((item) => item.id),
      );
    },
  );

  it('ranks the answers it was given and records no feed snapshot', async () => {
    const { repository, service } = setup(matchProfile(), open());

    await service.preview('u1', { learnTagIds: ['7'] });

    expect(repository.buildMatchProfile).toHaveBeenCalledWith({
      learnTagIds: ['7'],
    });
    expect(repository.findMatchProfile).not.toHaveBeenCalled();
    expect(repository.recordFeedSnapshot).not.toHaveBeenCalled();
  });

  it('lists the best five and counts them all', async () => {
    const many = Array.from({ length: 7 }, (_, index) => kvintet(`k${index}`));
    const { service } = setup(matchProfile(), many);

    const preview = await service.preview('u1', {});

    expect(preview.count).toBe(7);
    expect(preview.items.map((item) => item.id)).toEqual([
      'k0',
      'k1',
      'k2',
      'k3',
      'k4',
    ]);
  });

  it('answers an empty preview, not a fallback, when nothing is open', async () => {
    const { service } = setup(matchProfile(), []);

    await expect(service.preview('u1', {})).resolves.toEqual({
      count: 0,
      fallback: false,
      items: [],
    });
  });

  it('answers 409 already_in_kvintet to a member', async () => {
    const { repository, service } = setup(matchProfile(), []);
    repository.isMember.mockResolvedValue(true);

    const error = await service.preview('u1', {}).catch((e) => e);

    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getResponse()).toMatchObject({
      code: 'already_in_kvintet',
    });
    expect(repository.findOpenKvintets).not.toHaveBeenCalled();
  });
});
