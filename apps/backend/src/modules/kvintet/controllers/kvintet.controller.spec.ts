import { FormingPreviewController } from '@/modules/kvintet/controllers/forming-preview.controller';
import { KvintetController } from '@/modules/kvintet/controllers/kvintet.controller';
import { KvintetDetails } from '@/modules/kvintet/domain/kvintet';
import { MemberGuard } from '@/modules/kvintet/guards/member.guard';
import { KvintetRepository } from '@/modules/kvintet/repositories/kvintet.repository';
import { KvintetService } from '@/modules/kvintet/services/kvintet.service';
import {
  emptyMatchProfile,
  type MatchProfile,
  type MatchTag,
} from '@/modules/matching/matching';
import { OnboardedGuard } from '@/modules/profile/guards/onboarded.guard';
import { ProfileRepository } from '@/modules/profile/repositories/profile.repository';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import type { BetterAuth } from '@/shared/auth/providers/better-auth.provider';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import type { Response } from 'express';
import { mock } from 'jest-mock-extended';

// BillingService → StudentService loads a .tsx e-mail template, which unit specs do not.
jest.mock('@/modules/student/services/student-code-email', () => ({}));

const matchProfile = (overrides: Partial<MatchProfile> = {}): MatchProfile => ({
  ...emptyMatchProfile(),
  ...overrides,
});

// The real guard pulls in the better-auth provider (.tsx email templates, ESM-only
// packages) which this Jest setup does not load; its behaviour has its own spec.
jest.mock('@/shared/auth/providers/better-auth.provider', () => ({
  InjectBetterAuth: (): undefined => undefined,
}));
jest.mock('@/shared/auth/utils/get-session-from-request', () => ({
  getSessionFromRequest: jest.fn(),
}));

describe('KvintetController', () => {
  it('requires a signed-in and onboarded user on every route', () => {
    const guards = Reflect.getMetadata('__guards__', KvintetController);

    expect(guards).toContain(AuthenticatedUserGuard);
    expect(guards).toContain(OnboardedGuard);
  });

  it('keeps the landing page preview open to everyone, and only that', () => {
    expect(
      Reflect.getMetadata('__guards__', FormingPreviewController),
    ).toBeUndefined();
    expect(Reflect.getMetadata('path', FormingPreviewController)).toBe(
      'kvintets',
    );
  });

  it('rejects a non-onboarded user with 403 Forbidden', async () => {
    const profiles = mock<ProfileRepository>();
    profiles.isOnboarded.mockResolvedValue(false);
    const guard = new OnboardedGuard({} as BetterAuth, profiles);
    const context = {
      switchToHttp: () => ({
        getRequest: (): unknown => ({
          session: { user: { id: 'u1' } },
        }),
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('passes the category query on to the feed', async () => {
    const repository = mock<KvintetRepository>();
    repository.isMember.mockResolvedValue(false);
    repository.categoryExists.mockResolvedValue(true);
    repository.findMatchProfile.mockResolvedValue(matchProfile());
    repository.findOpenKvintets.mockResolvedValue([]);
    const controller = new KvintetController(new KvintetService(repository));

    await controller.feed(
      { id: 'u1', email: 'a@b.c', name: 'A', role: 'user' },
      { category: 'languages' },
    );

    expect(repository.findOpenKvintets).toHaveBeenCalledWith('languages');
  });

  it('answers the public preview with an allow-list of fields and nothing else', async () => {
    const repository = mock<KvintetRepository>();
    repository.findOpenKvintets.mockResolvedValue([
      {
        id: 'kvintet-1',
        title: 'Using AI at work',
        description: 'Prompts that actually help with everyday work.',
        categories: ['software-development'],
        members: [
          {
            position: 'Backend developer',
            meetingFrequency: 'WEEKLY',
            teach: ['python'],
            learn: ['ux-design'],
            interests: ['startups'],
            match: matchProfile({ latitude: 50.08, longitude: 14.44 }),
          },
        ],
      },
    ]);
    const controller = new FormingPreviewController(
      new KvintetService(repository),
    );

    const preview = await controller.formingPreview();
    const [item] = preview.items;

    // Anyone on the internet can read this: names, tags, user ids, places and scores must never
    // reach it, so a new field has to be added here on purpose.
    expect(Object.keys(preview)).toEqual(['items']);
    expect(Object.keys(item).sort()).toEqual([
      'capacity',
      'categories',
      'cover',
      'id',
      'memberCount',
      'members',
      'title',
    ]);
    expect(item.members).toEqual([{ position: 'Backend developer' }]);
    // Free text stays behind the sign-in (#280).
    expect(JSON.stringify(preview)).not.toContain('Prompts that actually help');
  });

  it('answers the feed with an allow-list of fields and nothing else', async () => {
    const repository = mock<KvintetRepository>();
    repository.isMember.mockResolvedValue(false);
    const python = (kind: 'TEACH' | 'LEARN'): MatchTag => ({
      slug: 'python',
      kind,
      categories: ['software-development'],
    });
    repository.findMatchProfile.mockResolvedValue(
      matchProfile({ tags: [python('LEARN')] }),
    );
    repository.findOpenKvintets.mockResolvedValue([
      {
        id: 'kvintet-1',
        title: 'Using AI at work',
        description: 'Prompts that actually help with everyday work.',
        categories: ['software-development'],
        members: [
          {
            position: 'Backend developer',
            meetingFrequency: 'WEEKLY',
            teach: ['python'],
            learn: [],
            interests: [],
            // Location and the rest of the profile are for ranking only.
            match: matchProfile({
              tags: [python('TEACH')],
              latitude: 50.08,
              longitude: 14.44,
              radiusKm: 20,
            }),
          },
        ],
      },
    ]);
    const controller = new KvintetController(new KvintetService(repository));

    const feed = await controller.feed(
      { id: 'u1', email: 'a@b.c', name: 'A', role: 'user' },
      {},
    );
    const [item] = feed.items;

    // A new field on the feed must be added here on purpose: names, e-mails,
    // user ids, locations and scores must never reach this response.
    expect(Object.keys(feed).sort()).toEqual(['fallback', 'items']);
    expect(Object.keys(item).sort()).toEqual([
      'capacity',
      'categories',
      'commonAvailability',
      'cover',
      'description',
      'id',
      'matches',
      'meetingFrequency',
      'memberCount',
      'members',
      'reasons',
      'title',
    ]);
    // Days and parts of the day only: never a place.
    expect(Object.keys(item.commonAvailability).sort()).toEqual([
      'afternoons',
      'evenings',
      'mornings',
      'weekdays',
      'weekends',
    ]);
    expect(Object.keys(item.members[0]).sort()).toEqual([
      'interests',
      'learn',
      'position',
      'teach',
    ]);
    expect(item.reasons).toContainEqual({ code: 'learn', tag: 'python' });
    for (const reason of item.reasons) {
      expect(['category', 'code', 'tag']).toEqual(
        expect.arrayContaining(Object.keys(reason)),
      );
    }
  });

  describe('member endpoints', () => {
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

    const mockUser = {
      id: 'u1',
      email: 'a@b.c',
      name: 'A',
      role: 'user' as const,
    };

    it('requires MemberGuard on marking the begins page as seen', () => {
      const guards = Reflect.getMetadata(
        '__guards__',
        KvintetController.prototype.markBeginsSeen,
      );

      expect(guards).toContain(MemberGuard);
    });

    it('requires MemberGuard on vote and leave, but not on getMyKvintet', () => {
      const getMyKvintetGuards = Reflect.getMetadata(
        '__guards__',
        KvintetController.prototype.getMyKvintet,
      );
      const voteGuards = Reflect.getMetadata(
        '__guards__',
        KvintetController.prototype.vote,
      );
      const leaveGuards = Reflect.getMetadata(
        '__guards__',
        KvintetController.prototype.leave,
      );

      // Being in no kvintet is an answer (204) there, not an error.
      expect(getMyKvintetGuards ?? []).not.toContain(MemberGuard);
      expect(voteGuards).toContain(MemberGuard);
      expect(leaveGuards).toContain(MemberGuard);
    });

    it('getMyKvintet returns formatted details', async () => {
      const service = mock<KvintetService>();
      service.getMyKvintet.mockResolvedValue(mockDetails);
      const controller = new KvintetController(service);

      const response = mock<Response>();
      const result = await controller.getMyKvintet(mockUser, response);

      expect(service.getMyKvintet).toHaveBeenCalledWith('u1');
      expect(result?.id).toBe('k1');
      expect(result?.description).toBe('Sdílíme prompty, které nám šetří čas.');
      expect(result?.createdAt).toBe('2026-10-21T10:00:00.000Z');
      expect(result?.activatedAt).toBeNull();
      expect(response.status).not.toHaveBeenCalled();
    });

    it('getMyKvintet answers 204 to someone in no kvintet', async () => {
      const service = mock<KvintetService>();
      service.getMyKvintet.mockResolvedValue(null);
      const controller = new KvintetController(service);
      const response = mock<Response>();

      const result = await controller.getMyKvintet(mockUser, response);

      expect(result).toBeUndefined();
      expect(response.status).toHaveBeenCalledWith(204);
    });

    it('vote returns updated formatted details', async () => {
      const service = mock<KvintetService>();
      service.vote.mockResolvedValue({
        ...mockDetails,
        activatedAt: new Date('2026-10-21T12:00:00Z'),
      });
      const controller = new KvintetController(service);

      const result = await controller.vote(mockUser);

      expect(service.vote).toHaveBeenCalledWith('u1');
      expect(result.activatedAt).toBe('2026-10-21T12:00:00.000Z');
    });

    it('leave returns success response', async () => {
      const service = mock<KvintetService>();
      service.leave.mockResolvedValue({ success: true });
      const controller = new KvintetController(service);

      const result = await controller.leave(mockUser);

      expect(service.leave).toHaveBeenCalledWith('u1');
      expect(result).toEqual({ success: true });
    });
  });
});
