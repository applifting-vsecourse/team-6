import { randomUUID } from 'node:crypto';
import { PrismaService } from '@/core/prisma/prisma.service';
import { Config } from '@/shared/config/config.service';
import { INestApplication } from '@nestjs/common';
import { createTestApp } from './create-test-app';
import { signedInUser, type SignedInUser } from './sign-in';

jest.mock('@/modules/student/services/student-code-email', () => ({}));

describe('payment demo without Stripe, against a real Postgres', () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;
  let admin: SignedInUser;
  let user: SignedInUser;

  beforeAll(async () => {
    ({ app, baseUrl } = await createTestApp());
    prisma = app.get(PrismaService);
    // A developer's own .env may hold Stripe test keys.
    Object.defineProperty(app.get(Config), 'billingEnabled', { value: false });
  });

  beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE "user", "kvintet" CASCADE`;
    admin = await signedInUser(prisma, 'demo-admin');
    user = await signedInUser(prisma, 'demo-user');
    await prisma.user.update({
      where: { id: admin.id },
      data: { role: 'admin' },
    });
  });

  afterAll(() => app.close());

  const call = (
    as: SignedInUser,
    method: string,
    path: string,
    body?: object,
  ): Promise<Response> =>
    fetch(`${baseUrl}/api/${path}`, {
      method,
      headers: { 'content-type': 'application/json', cookie: as.cookie },
      body: body && JSON.stringify(body),
    });

  const setState = async (state: string): Promise<number> =>
    (await call(user, 'PUT', 'me/billing/demo', { state })).status;

  // 404, not 402: AccessGuard let the join through to a kvintet that does not exist.
  const join = async (as: SignedInUser): Promise<number> =>
    (await call(as, 'POST', `kvintets/${randomUUID()}/members`)).status;

  it('puts only the picked account behind a paywall it can pay, cancel and fail', async () => {
    expect(await join(user)).toBe(404);

    expect(
      (
        await call(admin, 'POST', 'admin/billing-demo', {
          email: 'Demo-User@example.com',
        })
      ).status,
    ).toBe(204);
    expect(await join(user)).toBe(402);
    expect(await join(admin)).toBe(404);

    expect(await setState('ACTIVE')).toBe(204);
    expect(await join(user)).toBe(404);
    expect(await setState('CANCELLED')).toBe(204);
    expect(await join(user)).toBe(404);
    expect(await setState('PAYMENT_FAILED')).toBe(204);
    expect(await join(user)).toBe(402);
    // Nothing that the admin numbers or Stripe would ever count.
    expect(await prisma.subscription.count()).toBe(0);

    const list = await call(admin, 'GET', 'admin/billing-demo');
    expect(await list.json()).toEqual([
      { id: user.id, email: 'demo-user@example.com' },
    ]);
    expect(
      (await call(admin, 'DELETE', `admin/billing-demo/${user.id}`)).status,
    ).toBe(204);
    expect(await join(user)).toBe(404);
  });

  it('lets nobody turn it on for themselves', async () => {
    expect(await setState('ACTIVE')).toBe(404);
    expect(
      (
        await call(user, 'POST', 'admin/billing-demo', {
          email: 'demo-user@example.com',
        })
      ).status,
    ).toBe(403);
    expect((await call(user, 'GET', 'admin/billing-demo')).status).toBe(403);
    expect(
      (await call(user, 'DELETE', `admin/billing-demo/${user.id}`)).status,
    ).toBe(403);
  });

  it('refuses an unknown state and an unknown account', async () => {
    await call(admin, 'POST', 'admin/billing-demo', {
      email: 'demo-user@example.com',
    });
    expect(await setState('FREE_FOREVER')).toBe(400);
    expect(
      (
        await call(admin, 'POST', 'admin/billing-demo', {
          email: 'nobody@example.com',
        })
      ).status,
    ).toBe(404);
  });
});
