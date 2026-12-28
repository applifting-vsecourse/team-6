import { PrismaService } from '@/core/prisma/prisma.service';
import { DemoState } from '@/modules/billing/domain/billing';
import { Injectable } from '@nestjs/common';

export type DemoAccount = { id: string; email: string };

/** `user.billingDemo`: null while the demo is off for the account. */
@Injectable()
export class BillingDemoRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findState(userId: string): Promise<DemoState | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { billingDemo: true },
    });
    return user?.billingDemo ?? null;
  }

  /** False when the demo is not on for the account. */
  async setState(userId: string, state: DemoState): Promise<boolean> {
    const { count } = await this.prisma.user.updateMany({
      where: { id: userId, billingDemo: { not: null } },
      data: { billingDemo: state },
    });
    return count > 0;
  }

  list(): Promise<DemoAccount[]> {
    return this.prisma.user.findMany({
      where: { billingDemo: { not: null } },
      select: { id: true, email: true },
      orderBy: { email: 'asc' },
    });
  }

  /** From the start, unpaid; also restarts a demo already on. False when there is no such account. */
  async enable(email: string): Promise<boolean> {
    const { count } = await this.prisma.user.updateMany({
      where: { email },
      data: { billingDemo: 'NONE' },
    });
    return count > 0;
  }

  async disable(userId: string): Promise<void> {
    await this.prisma.user.updateMany({
      where: { id: userId },
      data: { billingDemo: null },
    });
  }
}
