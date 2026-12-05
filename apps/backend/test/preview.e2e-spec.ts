import { PrismaService } from '@/core/prisma/prisma.service';
import { INestApplication } from '@nestjs/common';
import { createTestApp } from './create-test-app';
import { signedInUser, type SignedInUser } from './sign-in';

jest.mock('@/core/email/render', () => ({
  renderEmail: () => Promise.resolve(''),
}));

describe('onboarding preview against a real Postgres', () => {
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

  const preview = (
    user: SignedInUser | null,
    body: unknown = {},
  ): Promise<Response> =>
    fetch(`${baseUrl}/api/kvintets/preview`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(user ? { cookie: user.cookie } : {}),
      },
      body: JSON.stringify(body),
    });

  const founderOfAKvintet = async (): Promise<SignedInUser> => {
    const founder = await signedInUser(prisma, 'preview-founder');
    const category = await prisma.category.findFirstOrThrow();
    await prisma.kvintet.create({
      data: {
        title: 'Preview kvintet',
        description: 'A kvintet used by the preview tests',
        categories: { create: { categoryId: category.id } },
        members: { create: { userId: founder.id } },
      },
    });
    return founder;
  };

  it('answers 401 without a session', async () => {
    expect((await preview(null)).status).toBe(401);
  });

  it('answers someone who has not finished onboarding, and records nothing', async () => {
    await founderOfAKvintet();
    const newcomer = await signedInUser(prisma, 'preview-newcomer', false);

    const response = await preview(newcomer, { weekdays: true });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      count: 1,
      items: [{ title: 'Preview kvintet', memberCount: 1 }],
    });
    await expect(prisma.feedSnapshot.count()).resolves.toBe(0);
  });

  it('answers 409 already_in_kvintet to a member', async () => {
    const response = await preview(await founderOfAKvintet());

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      code: 'already_in_kvintet',
    });
  });

  it.each([
    ['latitude', { latitude: 91 }],
    ['userId', { userId: 'someone-else' }],
  ])('answers 400 to a bad %s', async (field, body) => {
    const newcomer = await signedInUser(prisma, 'preview-newcomer', false);

    const response = await preview(newcomer, body);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      code: 'validation_failed',
      errors: [{ field }],
    });
  });
});
