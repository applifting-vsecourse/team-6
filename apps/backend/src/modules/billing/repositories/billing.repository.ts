import { PrismaService } from '@/core/prisma/prisma.service';
import { SubscriptionState } from '@/modules/billing/domain/billing';
import { Injectable } from '@nestjs/common';

/** Reads the `subscription` table; only the BetterAuth Stripe plugin writes it. */
@Injectable()
export class BillingRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findSubscriptions(userId: string): Promise<SubscriptionState[]> {
    const rows = await this.prisma.subscription.findMany({
      where: { referenceId: userId },
      orderBy: { createdAt: 'desc' },
      select: {
        status: true,
        periodEnd: true,
        cancelAtPeriodEnd: true,
        stripeSubscriptionId: true,
      },
    });
    return rows.map((r) => ({
      ...r,
      cancelAtPeriodEnd: r.cancelAtPeriodEnd ?? false,
    }));
  }
}
