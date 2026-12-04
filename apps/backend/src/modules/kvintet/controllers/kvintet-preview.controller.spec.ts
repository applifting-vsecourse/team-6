import { KvintetPreviewController } from '@/modules/kvintet/controllers/kvintet-preview.controller';
import { KvintetRepository } from '@/modules/kvintet/repositories/kvintet.repository';
import { KvintetService } from '@/modules/kvintet/services/kvintet.service';
import { emptyMatchProfile } from '@/modules/matching/matching';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import { mock } from 'jest-mock-extended';

// The real guard pulls in the better-auth provider (.tsx email templates, ESM-only
// packages) which this Jest setup does not load; its behaviour has its own spec.
jest.mock('@/shared/auth/providers/better-auth.provider', () => ({
  InjectBetterAuth: (): undefined => undefined,
}));
jest.mock('@/shared/auth/utils/get-session-from-request', () => ({
  getSessionFromRequest: jest.fn(),
}));

describe('KvintetPreviewController', () => {
  it('requires a signed-in user, who may not have finished onboarding', () => {
    const guards = Reflect.getMetadata('__guards__', KvintetPreviewController);

    expect(guards).toEqual([AuthenticatedUserGuard]);
  });

  it('has its own rate limit', () => {
    const limit = Reflect.getMetadata(
      'THROTTLER:LIMITdefault',
      KvintetPreviewController.prototype.preview,
    );

    expect(limit).toBe(120);
  });

  it('answers with an allow-list of fields and nothing else', async () => {
    const repository = mock<KvintetRepository>();
    repository.isMember.mockResolvedValue(false);
    repository.buildMatchProfile.mockResolvedValue(emptyMatchProfile());
    repository.findOpenKvintets.mockResolvedValue([
      {
        id: 'kvintet-1',
        title: 'Using AI at work',
        description: 'Prompts that actually help with everyday work.',
        categories: ['data-ai'],
        members: [
          {
            position: 'Backend developer',
            meetingFrequency: 'WEEKLY',
            teach: ['python'],
            learn: [],
            interests: [],
            match: { ...emptyMatchProfile(), latitude: 50.08, longitude: 14.4 },
          },
        ],
      },
    ]);
    const controller = new KvintetPreviewController(
      new KvintetService(repository),
    );

    const preview = await controller.preview(
      { id: 'u1', email: 'a@b.c', name: 'A', role: 'user' },
      {},
    );

    // A new field must be added here on purpose: no members, names, locations or scores.
    expect(Object.keys(preview).sort()).toEqual(['count', 'fallback', 'items']);
    expect(Object.keys(preview.items[0]).sort()).toEqual([
      'capacity',
      'commonAvailability',
      'cover',
      'id',
      'meetingFrequency',
      'memberCount',
      'title',
    ]);
    expect(preview.items[0].cover).toBe('data-ai');
  });
});
