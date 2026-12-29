import { isInviteValid, trialEnd } from '@/modules/billing/domain/billing';
import type { TrialInviteRepository } from '@/modules/billing/repositories/trial-invite.repository';
import { Logger } from '@nestjs/common';

const logger = new Logger('TrialInvite');

/**
 * #256: a sign-up that sends a valid `inviteCode` gets a month free. Runs after the user row is
 * committed, so a failure here never fails the sign-up; the person just has no trial. Only a new
 * account can redeem a link, and at most once (`trialEndsAt` still null).
 */
export async function grantInviteTrial(
  repository: Pick<TrialInviteRepository, 'findByCode' | 'grantTrial'>,
  userId: string,
  body: unknown,
  now: Date = new Date(),
): Promise<void> {
  const code = (body as { inviteCode?: unknown } | null | undefined)
    ?.inviteCode;
  if (typeof code !== 'string' || code === '') return;
  try {
    const invite = await repository.findByCode(code);
    if (!invite || !isInviteValid(invite, now)) return;
    await repository.grantTrial(userId, invite.id, trialEnd(now));
  } catch (error) {
    logger.error(`Could not grant the invite trial to user ${userId}`, error);
  }
}
