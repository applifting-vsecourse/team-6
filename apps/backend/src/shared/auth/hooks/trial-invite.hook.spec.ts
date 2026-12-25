import { Logger } from '@nestjs/common';
import { grantInviteTrial } from './trial-invite.hook';

const now = new Date('2026-12-10T12:00:00Z');

describe('grantInviteTrial (#256)', () => {
  const findByCode = jest.fn();
  const grantTrial = jest.fn();
  const repository = { findByCode, grantTrial };

  beforeEach(() => jest.resetAllMocks());

  it('grants a month from a valid link', async () => {
    findByCode.mockResolvedValue({
      id: 'i1',
      expiresAt: new Date('2027-01-01'),
    });
    await grantInviteTrial(repository, 'u1', { inviteCode: 'abc' }, now);
    expect(findByCode).toHaveBeenCalledWith('abc');
    expect(grantTrial).toHaveBeenCalledWith(
      'u1',
      'i1',
      new Date('2027-01-10T12:00:00Z'),
    );
  });

  it.each([
    ['an expired link', { id: 'i1', expiresAt: now }],
    ['an unknown link', null],
  ])('grants nothing for %s', async (_, invite) => {
    findByCode.mockResolvedValue(invite);
    await grantInviteTrial(repository, 'u1', { inviteCode: 'abc' }, now);
    expect(grantTrial).not.toHaveBeenCalled();
  });

  it.each([undefined, {}, { inviteCode: 42 }, { inviteCode: '' }])(
    'does not look anything up without a code (%p)',
    async (body) => {
      await grantInviteTrial(repository, 'u1', body, now);
      expect(findByCode).not.toHaveBeenCalled();
    },
  );

  it('never fails the sign-up', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
    findByCode.mockRejectedValue(new Error('db down'));
    await expect(
      grantInviteTrial(repository, 'u1', { inviteCode: 'abc' }, now),
    ).resolves.toBeUndefined();
  });
});
