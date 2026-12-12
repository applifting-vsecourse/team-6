import { PrismaService } from '@/core/prisma/prisma.service';
import { isInviteValid, trialEnd } from '@/modules/billing/domain/billing';
import { Logger } from '@nestjs/common';

const logger = new Logger('TrialInvite');

/**
 * #256: a sign-up that sends a valid `inviteCode` gets a month free. Runs after the user row is
 * committed, so a failure here never fails the sign-up; the person just has no trial. Only a new
 * account can redeem a link, and at most once (`trialEndsAt` still null).
 */
export async function grantInviteTrial(
  prisma: Pick<PrismaService, 'trialInvite' | 'user'>,
  userId: string,
  body: unknown,
  now: Date = new Date(),
): Promise<void> {
  const code = (body as { inviteCode?: unknown } | null | undefined)
    ?.inviteCode;
  if (typeof code !== 'string' || code === '') return;
  try {
    const invite = await prisma.trialInvite.findUnique({ where: { code } });
    if (!invite || !isInviteValid(invite, now)) return;
    await prisma.user.updateMany({
      where: { id: userId, trialEndsAt: null },
      data: { trialEndsAt: trialEnd(now), trialInviteId: invite.id },
    });
  } catch (error) {
    logger.error(`Could not grant the invite trial to user ${userId}`, error);
  }
}
