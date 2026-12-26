import { randomUUID } from 'node:crypto';
import { PrismaService } from '@/core/prisma/prisma.service';
import {
  AdminStatsRepository,
  MAX_KVINTETS,
} from '@/modules/admin/repositories/admin-stats.repository';

const databaseHost = new URL(process.env.DATABASE_URL ?? 'postgres://unset')
  .hostname;
if (!['localhost', '127.0.0.1'].includes(databaseHost)) {
  throw new Error(
    `Refusing to run integration tests against "${databaseHost}": use a local database.`,
  );
}

describe('AdminStatsRepository integration against Postgres', () => {
  const prefix = `it-adm-${randomUUID().slice(0, 8)}`;
  const prisma = new PrismaService();
  const repository = new AdminStatsRepository(prisma);
  const hour = 3_600_000;
  const now = new Date();
  // The database holds other rows too, so every assertion is a before/after difference.
  const since = new Date(now.getTime() - hour);
  let categoryId: number;

  const createUser = async (
    name: string,
    options: { onboarded?: boolean; sessions?: Date[] } = {},
  ): Promise<string> => {
    const id = `${prefix}-${name}`;
    await prisma.user.create({
      data: {
        id,
        name: id,
        username: id,
        email: `${id}@example.com`,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
        ...(options.onboarded && {
          profile: { create: { onboardingCompletedAt: now } },
        }),
        sessions: {
          create: (options.sessions ?? []).map((updatedAt, i) => ({
            id: `${id}-s${i}`,
            token: `${id}-t${i}`,
            expiresAt: new Date(now.getTime() + hour),
            createdAt: updatedAt,
            updatedAt,
          })),
        },
      },
    });
    return id;
  };

  const createKvintet = async (
    name: string,
    status: 'FORMING' | 'ACTIVE',
    memberIds: string[],
  ): Promise<void> => {
    await prisma.kvintet.create({
      data: {
        title: `${prefix}-${name}`,
        description: `${prefix} description`,
        status,
        categories: { create: [{ categoryId }] },
        members: { create: memberIds.map((userId) => ({ userId })) },
      },
    });
  };

  beforeAll(async () => {
    await prisma.$connect();
    categoryId = (
      await prisma.category.findFirstOrThrow({ select: { id: true } })
    ).id;
  });

  afterAll(async () => {
    await prisma.kvintet.deleteMany({
      where: { title: { startsWith: prefix } },
    });
    await prisma.user.deleteMany({ where: { id: { startsWith: prefix } } });
    await prisma.$disconnect();
  });

  it('counts users, this week, onboardings and each user once for sessions since the cut-off', async () => {
    const weekAgo = new Date(now.getTime() - 7 * 24 * hour);
    const before = (await repository.getStats(since, weekAgo, now)).users;

    const recent = new Date(now.getTime() - hour / 2);
    const old = new Date(now.getTime() - 2 * hour);
    await createUser('onboarded-twice-active', {
      onboarded: true,
      sessions: [recent, now], // two recent sessions still count as one person
    });
    await createUser('plain-active', { sessions: [recent] });
    await createUser('only-old-session', { sessions: [old] });

    const after = (await repository.getStats(since, weekAgo, now)).users;

    expect(after.registered - before.registered).toBe(3);
    expect(after.registeredThisWeek - before.registeredThisWeek).toBe(3);
    expect(after.onboarded - before.onboarded).toBe(1);
    expect(after.activeToday - before.activeToday).toBe(2);
  });

  it('counts each person once per subscription tile, and a subscriber never as on a free month', async () => {
    const day = 24 * hour;
    const at = (offset: number): Date => new Date(now.getTime() + offset);
    const weekAgo = at(-7 * day);
    const before = (await repository.getStats(since, weekAgo, now))
      .subscriptions;

    const seed = async (
      name: string,
      user: { trialEndsAt?: Date; createdAt?: Date; verifiedAt?: Date } = {},
      subscriptions: {
        status: string;
        periodEnd?: Date;
        createdAt?: Date;
      }[] = [],
    ): Promise<void> => {
      const id = await createUser(name);
      const { verifiedAt, ...data } = user;
      await prisma.user.update({
        where: { id },
        data: {
          ...data,
          ...(verifiedAt && {
            studentVerification: {
              create: { emailHash: id, domain: 'cuni.cz', verifiedAt },
            },
          }),
          subscriptions: {
            create: subscriptions.map((subscription, i) => ({
              id: `${id}-sub${i}`,
              plan: 'yearly',
              createdAt: now,
              ...subscription,
            })),
          },
        },
      });
    };

    // Paying: 4, of them 3 this week.
    await seed('sub-active', {}, [
      { status: 'active', periodEnd: at(day) },
      { status: 'past_due', periodEnd: at(-day) }, // an older one that failed
    ]);
    await seed('sub-old', {}, [
      { status: 'active', periodEnd: at(day), createdAt: at(-8 * day) },
    ]);
    await seed('sub-in-free-month', { trialEndsAt: at(day) }, [
      { status: 'trialing', periodEnd: at(day) },
    ]);
    await seed('sub-in-grace', {}, [
      { status: 'active', periodEnd: at(-hour) },
    ]);
    // Neither paying nor failed.
    await seed('sub-long-ended', {}, [
      { status: 'active', periodEnd: at(-2 * day) },
    ]);
    await seed('sub-canceled', {}, [
      { status: 'canceled', periodEnd: at(day) },
    ]);
    // On a free month: 2, of them 1 this week.
    await seed('trial-abandoned-checkout', { trialEndsAt: at(day) }, [
      { status: 'incomplete' },
    ]);
    await seed('trial-older', {
      trialEndsAt: at(day),
      createdAt: at(-8 * day),
    });
    await seed('trial-ended', { trialEndsAt: at(-1) });
    // Students: 1.
    await seed('student', { verifiedAt: at(-300 * day) });
    await seed('student-expired', { verifiedAt: at(-367 * day) });
    // Payment failed: 1.
    await seed('sub-failed', {}, [
      { status: 'past_due', periodEnd: at(day) },
    ]);

    const after = (await repository.getStats(since, weekAgo, now))
      .subscriptions;
    const added = Object.fromEntries(
      Object.entries(after).map(([key, value]) => [
        key,
        value - before[key as keyof typeof before],
      ]),
    );
    expect(added).toEqual({
      paying: 4,
      payingThisWeek: 3,
      freeMonth: 2,
      freeMonthThisWeek: 1,
      students: 1,
      paymentFailed: 1,
    });
  });

  it('lists each kvintet with its seats', async () => {
    const weekAgo = new Date(now.getTime() - 7 * 24 * hour);
    const [a, b, c, d] = await Promise.all(
      ['m1', 'm2', 'm3', 'm4'].map((name) => createUser(name)),
    );

    await createKvintet('forming-small', 'FORMING', [a]);
    await createKvintet('forming-ready', 'FORMING', [b, c]);
    await createKvintet('started', 'ACTIVE', [d]);

    const { kvintets, kvintetsTotal } = await repository.getStats(
      since,
      weekAgo,
      now,
    );

    const mine = kvintets.filter((k) => k.title.startsWith(prefix));
    expect(mine.map((k) => [k.title, k.status, k.members]).sort()).toEqual([
      [`${prefix}-forming-ready`, 'FORMING', 2],
      [`${prefix}-forming-small`, 'FORMING', 1],
      [`${prefix}-started`, 'ACTIVE', 1],
    ]);
    expect(mine[0].category).toEqual(expect.any(String));
    // Newest first, and never more than the cap.
    const times = kvintets.map((k) => k.createdAt.getTime());
    expect(times).toEqual([...times].sort((x, y) => y - x));
    expect(kvintets.length).toBeLessThanOrEqual(MAX_KVINTETS);
    expect(kvintetsTotal).toBeGreaterThanOrEqual(kvintets.length);
  });
});
