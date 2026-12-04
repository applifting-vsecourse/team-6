import { PrismaService } from '@/core/prisma/prisma.service';
import { INestApplication } from '@nestjs/common';
import { createTestApp } from './create-test-app';
import { signedInUser, type SignedInUser } from './sign-in';

jest.mock('@/core/email/render', () => ({
  renderEmail: () => Promise.resolve(''),
}));

describe('GET /kvintets/mine against a real Postgres', () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;

  beforeAll(async () => {
    ({ app, baseUrl } = await createTestApp());
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE "user", "kvintet" CASCADE`;
  });

  afterAll(async () => {
    await app.close();
  });

  const mine = (user: SignedInUser): Promise<Response> =>
    fetch(`${baseUrl}/api/kvintets/mine`, { headers: { cookie: user.cookie } });

  it('answers 204 with no body to someone in no kvintet', async () => {
    const response = await mine(await signedInUser(prisma, 'mine-outsider'));

    expect(response.status).toBe(204);
    await expect(response.text()).resolves.toBe('');
  });

  it('answers a member with their kvintet', async () => {
    const member = await signedInUser(prisma, 'mine-member');
    await prisma.kvintet.create({
      data: {
        title: 'Mine kvintet',
        description: 'A kvintet used by this test',
        members: { create: { userId: member.id } },
      },
    });

    const response = await mine(member);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      title: 'Mine kvintet',
    });
  });

  it('still answers 403 before onboarding is finished', async () => {
    const newcomer = await signedInUser(prisma, 'mine-newcomer', false);

    expect((await mine(newcomer)).status).toBe(403);
  });
});
