import { PrismaService } from '@/core/prisma/prisma.service';
import { TrialInvite } from '@/modules/billing/domain/trial-invite';
import { Injectable } from '@nestjs/common';

@Injectable()
export class TrialInviteRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(code: string, expiresAt: Date): Promise<TrialInvite> {
    const invite = await this.prisma.trialInvite.create({
      data: { code, expiresAt },
    });
    return { ...invite, signUps: 0 };
  }

  /** Newest first, with how many accounts got their trial from each. */
  async list(): Promise<TrialInvite[]> {
    const invites = await this.prisma.trialInvite.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { users: true } } },
    });
    return invites.map(({ _count, ...invite }) => ({
      ...invite,
      signUps: _count.users,
    }));
  }

  findByCode(code: string): Promise<{ id: string; expiresAt: Date } | null> {
    return this.prisma.trialInvite.findUnique({
      where: { code },
      select: { id: true, expiresAt: true },
    });
  }

  /** Gives the account its free month, unless it has had one. */
  async grantTrial(
    userId: string,
    inviteId: string,
    trialEndsAt: Date,
  ): Promise<void> {
    await this.prisma.user.updateMany({
      where: { id: userId, trialEndsAt: null },
      data: { trialEndsAt, trialInviteId: inviteId },
    });
  }

  /** Moves a still-valid invite's expiry to `now`; false when there is no such invite. */
  async expire(id: string, now: Date): Promise<boolean> {
    const exists = await this.prisma.trialInvite.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) return false;
    // An already expired invite keeps its own, earlier date.
    await this.prisma.trialInvite.updateMany({
      where: { id, expiresAt: { gt: now } },
      data: { expiresAt: now },
    });
    return true;
  }
}
