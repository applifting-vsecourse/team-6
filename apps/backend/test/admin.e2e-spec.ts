import { PrismaService } from '@/core/prisma/prisma.service';
import { INestApplication } from '@nestjs/common';
import { createTestApp } from './create-test-app';

jest.mock('@/core/email/render', () => ({
  renderEmail: () => Promise.resolve(''),
}));

describe('GET /admin/stats against a real Postgres', () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;

  beforeAll(async () => {
    ({ app, baseUrl } = await createTestApp());
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE "user" CASCADE`;
    await prisma.$executeRaw`TRUNCATE "kvintet" CASCADE`;
  });

  afterAll(async () => {
    await app.close();
  });

  // Real sign-up and sign-in, so the cookie and the role check are the production ones.
  const signIn = async (email: string, role: 'user' | 'admin') => {
    const credentials = { email, password: 'password1' };
    const up = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ...credentials,
        name: email,
        acceptCodeOfConduct: true,
      }),
    });
    expect(up.status).toBe(200);
    await prisma.user.update({
      where: { email },
      data: { role, emailVerified: true },
    });
    const res = await fetch(`${baseUrl}/api/auth/sign-in/email`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    expect(res.status).toBe(200);
    return res.headers
      .getSetCookie()
      .map((cookie) => cookie.split(';')[0])
      .join('; ');
  };

  const getStats = (cookie?: string): Promise<Response> =>
    fetch(`${baseUrl}/api/admin/stats`, { headers: cookie ? { cookie } : {} });

  it('is closed to anonymous callers and to members', async () => {
    const member = await signIn('member@example.com', 'user');

    expect((await getStats()).status).toBe(401);
    expect((await getStats(member)).status).toBe(403);
  });

  it('returns numbers that match the database, and no personal data', async () => {
    const admin = await signIn('admin@example.com', 'admin');
    const monthAgo = new Date(Date.now() - 30 * 24 * 3_600_000);
    const [a, b, c] = await Promise.all(
      ['a', 'b', 'c'].map((name) =>
        prisma.user.create({
          data: {
            id: `u-${name}`,
            name: `Secret Name ${name}`,
            username: `u-${name}`,
            email: `${name}@secret.example`,
            emailVerified: true,
            createdAt: name === 'c' ? monthAgo : new Date(),
            updatedAt: new Date(),
          },
        }),
      ),
    );
    await prisma.subscription.create({
      data: {
        id: 'sub-a',
        plan: 'yearly',
        referenceId: a.id,
        status: 'active',
        periodEnd: new Date(Date.now() + 24 * 3_600_000),
      },
    });
    await prisma.profile.create({
      data: { userId: a.id, onboardingCompletedAt: new Date() },
    });
    const category = await prisma.category.findFirstOrThrow({
      orderBy: { sortOrder: 'asc' },
    });
    const create = (
      title: string,
      status: 'FORMING' | 'ACTIVE',
      ids: string[],
    ) =>
      prisma.kvintet.create({
        data: {
          title,
          description: 'd',
          status,
          categories: { create: [{ categoryId: category.id }] },
          members: { create: ids.map((userId) => ({ userId })) },
        },
      });
    await create('Forming one', 'FORMING', [a.id]);
    await create('Started one', 'ACTIVE', [b.id, c.id]);

    const res = await getStats(admin);

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      users: Record<string, number>;
      subscriptions: Record<string, number>;
      kvintets: Record<string, unknown>[];
    };
    // 3 plain users + the admin; the admin signed in today and has no profile.
    expect(body.users).toEqual({
      registered: 4,
      registeredThisWeek: 3,
      onboarded: 1,
      activeToday: 1,
      inKvintet: 3,
      inActiveKvintet: 2,
    });
    expect(body.subscriptions).toEqual({
      paying: 1,
      payingThisWeek: 1,
      freeMonth: 0,
      freeMonthThisWeek: 0,
      students: 0,
      paymentFailed: 0,
    });
    expect(
      body.kvintets.map((k) => [k.title, k.status, k.members, k.category]),
    ).toEqual(
      expect.arrayContaining([
        ['Forming one', 'FORMING', 1, category.slug],
        ['Started one', 'ACTIVE', 2, category.slug],
      ]),
    );
    expect(body.kvintets).toHaveLength(2);
    expect(JSON.stringify(body)).not.toMatch(/secret|u-a|@/i);
  });
});
