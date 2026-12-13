import { PrismaService } from '@/core/prisma/prisma.service';
import { AdminStats } from '@/modules/admin/domain/admin-stats';
import { isVotingOpen } from '@/modules/kvintet/domain/kvintet';
import { Injectable } from '@nestjs/common';

// The list is not paginated: only the newest kvintets are sent, so the response stays bounded.
export const MAX_KVINTETS = 200;

@Injectable()
export class AdminStatsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(since: Date, weekAgo: Date): Promise<AdminStats> {
    const [
      registered,
      registeredThisWeek,
      onboarded,
      activeToday,
      inKvintet,
      inActiveKvintet,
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
