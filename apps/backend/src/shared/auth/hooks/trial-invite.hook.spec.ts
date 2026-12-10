import { Logger } from '@nestjs/common';
import { grantInviteTrial } from './trial-invite.hook';

const now = new Date('2026-12-10T12:00:00Z');

describe('grantInviteTrial (#256)', () => {
  const findUnique = jest.fn();
  const updateMany = jest.fn();
  const prisma = {
    trialInvite: { findUnique },
    user: { updateMany },
  } as unknown as Parameters<typeof grantInviteTrial>[0];

  beforeEach(() => jest.resetAllMocks());

  it('grants a month from a valid link, once per account', async () => {
    findUnique.mockResolvedValue({
      id: 'i1',
      expiresAt: new Date('2027-01-01'),
    });
    await grantInviteTrial(prisma, 'u1', { inviteCode: 'abc' }, now);
    expect(findUnique).toHaveBeenCalledWith({ where: { code: 'abc' } });
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 'u1', trialEndsAt: null },
      data: {
        trialEndsAt: new Date('2027-01-10T12:00:00Z'),
        trialInviteId: 'i1',
      },
    });
  });

  it.each([
    ['an expired link', { id: 'i1', expiresAt: now }],
    ['an unknown link', null],
  ])('grants nothing for %s', async (_, invite) => {
    findUnique.mockResolvedValue(invite);
    await grantInviteTrial(prisma, 'u1', { inviteCode: 'abc' }, now);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it.each([undefined, {}, { inviteCode: 42 }, { inviteCode: '' }])(
    'does not look anything up without a code (%p)',
    async (body) => {
      await grantInviteTrial(prisma, 'u1', body, now);
      expect(findUnique).not.toHaveBeenCalled();
    },
  );

  it('never fails the sign-up', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
    findUnique.mockRejectedValue(new Error('db down'));
    await expect(
      grantInviteTrial(prisma, 'u1', { inviteCode: 'abc' }, now),
    ).resolves.toBeUndefined();
  });
});
