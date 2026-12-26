import { PrismaService } from '@/core/prisma/prisma.service';
import { Prisma } from '@/generated/prisma/client';
import { AdminStats } from '@/modules/admin/domain/admin-stats';
import { RENEWAL_GRACE_MS } from '@/modules/billing/domain/billing';
import { isVotingOpen } from '@/modules/kvintet/domain/kvintet';
import { verifiedSince } from '@/modules/student/domain/student';
import { Injectable } from '@nestjs/common';

// The list is not paginated: only the newest kvintets are sent, so the response stays bounded.
export const MAX_KVINTETS = 200;

@Injectable()
export class AdminStatsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(since: Date, weekAgo: Date, now: Date): Promise<AdminStats> {
    // The same rule as `subscriptionGrantsAccess` in billing/domain/billing.ts.
    const grantsAccess: Prisma.SubscriptionWhereInput = {
      status: { in: ['active', 'trialing'] },
      periodEnd: { gt: new Date(now.getTime() - RENEWAL_GRACE_MS) },
    };
    // A subscriber counts as paying even while their free month still runs.
    const onFreeMonth: Prisma.UserWhereInput = {
      trialEndsAt: { gt: now },
      subscriptions: { none: grantsAccess },
    };

    const [
      registered,
      registeredThisWeek,
      onboarded,
      activeToday,
      inKvintet,
      inActiveKvintet,
      paying,
      payingThisWeek,
      freeMonth,
      freeMonthThisWeek,
      students,
      paymentFailed,
      kvintetsTotal,
      kvintets,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { createdAt: { gte: weekAgo } } }),
      this.prisma.profile.count({
        where: { onboardingCompletedAt: { not: null } },
      }),
      // Counted in the database: Prisma's count() cannot do DISTINCT on a column.
      this.prisma.$queryRaw<[{ count: number }]>`
          SELECT COUNT(DISTINCT "userId")::int AS count
          FROM "session" WHERE "updatedAt" >= ${since}
        `.then(([row]) => row.count),
      // A user is in at most one kvintet (KvintetMember.userId is unique).
      this.prisma.kvintetMember.count(),
      this.prisma.kvintetMember.count({
        where: { kvintet: { status: 'ACTIVE' } },
      }),
      this.prisma.user.count({
        where: { subscriptions: { some: grantsAccess } },
      }),
      this.prisma.user.count({
        where: {
          subscriptions: {
            some: { ...grantsAccess, createdAt: { gte: weekAgo } },
          },
        },
      }),
      this.prisma.user.count({ where: onFreeMonth }),
      // An invite trial is only ever granted at sign-up.
      this.prisma.user.count({
        where: { ...onFreeMonth, createdAt: { gte: weekAgo } },
      }),
      this.prisma.studentVerification.count({
        where: { verifiedAt: { gt: verifiedSince(now) } },
      }),
      this.prisma.user.count({
        where: {
          subscriptions: { some: { status: 'past_due' }, none: grantsAccess },
        },
      }),
      this.prisma.kvintet.count(),
      this.prisma.kvintet.findMany({
        orderBy: { createdAt: 'desc' },
        take: MAX_KVINTETS,
        select: {
          id: true,
          title: true,
          status: true,
          createdAt: true,
          categories: {
            orderBy: { category: { sortOrder: 'asc' } },
            take: 1,
            select: { category: { select: { slug: true } } },
          },
          _count: { select: { members: true } },
        },
      }),
    ]);

    return {
      users: {
        registered,
        registeredThisWeek,
        onboarded,
        activeToday,
        inKvintet,
        inActiveKvintet,
      },
      subscriptions: {
        paying,
        payingThisWeek,
        freeMonth,
        freeMonthThisWeek,
        students,
        paymentFailed,
      },
      kvintetsTotal,
      kvintets: kvintets.map((kvintet) => ({
        id: kvintet.id,
        title: kvintet.title,
        category: kvintet.categories[0]?.category.slug ?? null,
        status: kvintet.status,
        members: kvintet._count.members,
        votingOpen: isVotingOpen(kvintet.status, kvintet._count.members),
        createdAt: kvintet.createdAt,
      })),
    };
  }
}
