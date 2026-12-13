import { TrialInviteRepository } from '@/modules/billing/repositories/trial-invite.repository';
import { mock } from 'jest-mock-extended';
import { TrialInviteService } from './trial-invite.service';

const now = new Date('2026-12-10T12:00:00Z');
const later = new Date('2027-01-31T23:59:59Z');

describe('TrialInviteService', () => {
  const repository = mock<TrialInviteRepository>();
  const service = new TrialInviteService(repository);

  beforeEach(() => jest.resetAllMocks());

  it('creates a link with an unguessable code', async () => {
    repository.create.mockImplementation((code, expiresAt) =>
      Promise.resolve({
        id: 'i1',
        code,
        expiresAt,
        createdAt: now,
        signUps: 0,
      }),
    );
    const invite = await service.create(later, now);
    expect(invite.code).toMatch(/^[\w-]{22}$/);
    expect(invite.expiresAt).toBe(later);
  });

  it('refuses an expiry that is not in the future', async () => {
    await expect(service.create(now, now)).rejects.toMatchObject({
      status: 400,
      response: { code: 'trial_invite_expiry_past' },
    });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('says why a link gives no free month', async () => {
    repository.findByCode.mockResolvedValue(null);
    await expect(service.check('x', now)).rejects.toMatchObject({
      status: 404,
      response: { code: 'trial_invite_not_found' },
    });
    repository.findByCode.mockResolvedValue({ id: 'i1', expiresAt: now });
    await expect(service.check('x', now)).rejects.toMatchObject({
      status: 410,
      response: { code: 'trial_invite_expired' },
    });
  });

  it('confirms a valid link', async () => {
    repository.findByCode.mockResolvedValue({ id: 'i1', expiresAt: later });
    expect(await service.check('x', now)).toEqual({ expiresAt: later });
  });

  it('is 404 when expiring a link that does not exist', async () => {
    repository.expire.mockResolvedValue(false);
    await expect(service.expire('nope', now)).rejects.toMatchObject({
      status: 404,
    });
  });
});
