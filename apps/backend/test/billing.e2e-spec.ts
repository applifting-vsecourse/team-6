// First, before anything that builds Config: it reads the environment when loaded.
import './billing-env';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '@/core/prisma/prisma.service';
import { TrialInviteRepository } from '@/modules/billing/repositories/trial-invite.repository';
import { createStripeClient } from '@/shared/auth/config/better-auth.config';
import { INestApplication } from '@nestjs/common';
import { STRIPE_ENV } from './billing-env';
import { createTestApp } from './create-test-app';
import { signedInUser, type SignedInUser } from './sign-in';

jest.mock('@/modules/student/services/student-code-email', () => ({}));

const DAY = 86_400_000;

describe('billing (#253) against a real Postgres', () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;
  let counter = 0;
  const stripe = createStripeClient(STRIPE_ENV.STRIPE_SECRET_KEY);

  beforeAll(async () => {
    ({ app, baseUrl } = await createTestApp());
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE "user", "kvintet", "trial_invite" CASCADE`;
  });

  afterAll(async () => {
    await app.close();
    for (const key of Object.keys(STRIPE_ENV)) delete process.env[key];
  });

  const signUp = (): Promise<SignedInUser> =>
    signedInUser(prisma, `billing-user-${++counter}`);

  const start = (user: SignedInUser): Promise<Response> =>
    fetch(`${baseUrl}/api/kvintets`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: user.cookie },
      body: JSON.stringify({
        title: 'Spanish over coffee',
        categorySlugs: ['languages'],
        description: 'Practising conversation every week.',
      }),
    });

  const join = (user: SignedInUser, id = randomUUID()): Promise<Response> =>
    fetch(`${baseUrl}/api/kvintets/${id}/members`, {
      method: 'POST',
      headers: { cookie: user.cookie },
    });

  const billing = async (
    user: SignedInUser,
  ): Promise<Record<string, unknown>> =>
    (await (
      await fetch(`${baseUrl}/api/me/billing`, {
        headers: { cookie: user.cookie },
      })
    ).json()) as Record<string, unknown>;

  const seedSubscription = (
    user: SignedInUser,
    status: string,
    periodEnd = new Date(Date.now() + 30 * DAY),
  ): Promise<unknown> =>
    prisma.subscription.create({
      data: {
        id: `sub-row-${user.id}`,
        plan: 'yearly',
        referenceId: user.id,
        stripeCustomerId: `cus_${user.id}`,
        stripeSubscriptionId: `sub_${user.id}`,
        status,
        periodStart: new Date(),
        periodEnd,
      },
    });

  const webhook = (
    user: SignedInUser,
    type: string,
    object: Record<string, unknown>,
    secret = STRIPE_ENV.STRIPE_WEBHOOK_SECRET,
  ): Promise<Response> => {
    const payload = JSON.stringify({
      id: `evt_${randomUUID()}`,
      object: 'event',
      type,
      data: {
        object: {
          id: `sub_${user.id}`,
          object: 'subscription',
          customer: `cus_${user.id}`,
          cancel_at_period_end: false,
          cancel_at: null,
          canceled_at: null,
          ended_at: null,
          metadata: {},
          items: {
            data: [
              {
                price: {
                  id: STRIPE_ENV.STRIPE_PRICE_ID,
                  recurring: { interval: 'year' },
                },
                quantity: 1,
                current_period_start: Math.floor(Date.now() / 1000),
                current_period_end: Math.floor((Date.now() + 30 * DAY) / 1000),
              },
            ],
          },
          ...object,
        },
      },
    });
    return fetch(`${baseUrl}/api/auth/stripe/webhook`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'stripe-signature': stripe.webhooks.generateTestHeaderString({
          payload,
          secret,
        }),
      },
      body: payload,
    });
  };

  const subscriptionRow = (user: SignedInUser) =>
    prisma.subscription.findMany({ where: { referenceId: user.id } });

  it('requires a session', async () => {
    expect((await fetch(`${baseUrl}/api/me/billing`)).status).toBe(401);
    expect((await fetch(`${baseUrl}/api/billing/price`)).status).toBe(401);
  });

  it('refuses start and join with 402 subscription_required without access', async () => {
    const user = await signUp();

    const started = await start(user);
    expect(started.status).toBe(402);
    expect(((await started.json()) as { code: string }).code).toBe(
      'subscription_required',
    );
    expect((await join(user)).status).toBe(402);
    expect(await billing(user)).toEqual({
      enabled: true,
      hasAccess: false,
      via: null,
      subscription: null,
      trialEndsAt: null,
      demo: false,
    });
  });

  it('lets an active subscriber start a kvintet', async () => {
    const user = await signUp();
    await seedSubscription(user, 'active');

    expect((await start(user)).status).toBe(201);
    expect(await billing(user)).toMatchObject({
      hasAccess: true,
      via: 'subscription',
    });
  });

  it('lets a verified student start a kvintet for free', async () => {
    const user = await signUp();
    await prisma.studentVerification.create({
      data: {
        userId: user.id,
        emailHash: `hash-${user.id}`,
        domain: 'cuni.cz',
        verifiedAt: new Date(),
      },
    });

    expect((await start(user)).status).toBe(201);
    expect(await billing(user)).toMatchObject({ via: 'student' });
  });

  it('lets a flagged team account start and join without paying (#254)', async () => {
    const user = await signUp();
    await prisma.user.update({
      where: { id: user.id },
      data: { freeAccess: true },
    });

    // 404, not 402: AccessGuard let the join through to a kvintet that does not exist.
    expect((await join(user)).status).toBe(404);
    expect((await start(user)).status).toBe(201);
    expect(await billing(user)).toEqual({
      enabled: true,
      hasAccess: true,
      via: 'free',
      subscription: null,
      trialEndsAt: null,
      demo: false,
    });
  });

  it('refuses a past_due subscriber (failed payment cuts access at once)', async () => {
    const user = await signUp();
    await seedSubscription(user, 'past_due');

    expect((await start(user)).status).toBe(402);
  });

  it('refuses a subscription whose period ended long ago, whatever its status says', async () => {
    const user = await signUp();
    await seedSubscription(user, 'active', new Date(Date.now() - 3 * DAY));

    expect((await start(user)).status).toBe(402);
  });

  it('rejects a webhook with a bad signature and changes nothing', async () => {
    const user = await signUp();
    await seedSubscription(user, 'active');

    const res = await webhook(
      user,
      'customer.subscription.updated',
      { status: 'canceled' },
      'whsec_wrong',
    );

    expect(res.status).toBe(400);
    expect((await subscriptionRow(user))[0].status).toBe('active');
  });

  it('reflects a renewal, and is safe to receive twice', async () => {
    const user = await signUp();
    await seedSubscription(user, 'active', new Date(Date.now() + DAY));
    const renewedUntil = Math.floor((Date.now() + 31 * DAY) / 1000);
    const renewal = {
      status: 'active',
      items: {
        data: [
          {
            price: {
              id: STRIPE_ENV.STRIPE_PRICE_ID,
              recurring: { interval: 'year' },
            },
            quantity: 1,
            current_period_start: Math.floor(Date.now() / 1000),
            current_period_end: renewedUntil,
          },
        ],
      },
    };

    expect(
      (await webhook(user, 'customer.subscription.updated', renewal)).status,
    ).toBe(200);
    expect(
      (await webhook(user, 'customer.subscription.updated', renewal)).status,
    ).toBe(200);

    const rows = await subscriptionRow(user);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('active');
    expect(rows[0].periodEnd!.getTime()).toBe(renewedUntil * 1000);
  });

  it('reflects a failed renewal payment', async () => {
    const user = await signUp();
    await seedSubscription(user, 'active');

    await webhook(user, 'customer.subscription.updated', {
      status: 'past_due',
    });

    expect(await billing(user)).toMatchObject({
      hasAccess: false,
      subscription: { status: 'past_due' },
    });
  });

  it('reflects a cancellation: access until the period ends, then none', async () => {
    const user = await signUp();
    await seedSubscription(user, 'active');

    await webhook(user, 'customer.subscription.updated', {
      status: 'active',
      cancel_at_period_end: true,
    });
    expect(await billing(user)).toMatchObject({
      hasAccess: true,
      subscription: { cancelAtPeriodEnd: true },
    });

    await webhook(user, 'customer.subscription.deleted', {
      status: 'canceled',
    });
    expect(await billing(user)).toMatchObject({
      hasAccess: false,
      subscription: { status: 'canceled' },
    });
  });

  it('removes the subscription rows with the account', async () => {
    const user = await signUp();
    await seedSubscription(user, 'canceled');

    const res = await fetch(`${baseUrl}/api/me`, {
      method: 'DELETE',
      headers: { cookie: user.cookie },
    });

    expect(res.status).toBeLessThan(300);
    expect(await subscriptionRow(user)).toHaveLength(0);
  });

  describe('trial invites (#256)', () => {
    const asAdmin = async (): Promise<SignedInUser> => {
      const admin = await signedInUser(prisma, `billing-admin-${++counter}`);
      await prisma.user.update({
        where: { id: admin.id },
        data: { role: 'admin' },
      });
      return admin;
    };

    const createInvite = (
      user: SignedInUser,
      expiresAt: Date,
    ): Promise<Response> =>
      fetch(`${baseUrl}/api/admin/trial-invites`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: user.cookie },
        body: JSON.stringify({ expiresAt }),
      });

    // A real sign-up through BetterAuth, so the hook runs as in production.
    const signUpWith = async (inviteCode: string): Promise<SignedInUser> => {
      const res = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: `invited-${++counter}@example.com`,
          password: 'password1',
          name: 'Invited',
          acceptCodeOfConduct: true,
          inviteCode,
        }),
      });
      expect(res.status).toBe(200);
      const { user } = (await res.json()) as { user: { id: string } };
      const cookie = res.headers
        .getSetCookie()
        .map((c) => c.split(';')[0])
        .join('; ');
      return { id: user.id, cookie };
    };

    it('refuses a non-admin', async () => {
      const user = await signUp();
      expect(
        (await createInvite(user, new Date(Date.now() + DAY))).status,
      ).toBe(403);
      expect(
        (
          await fetch(`${baseUrl}/api/admin/trial-invites`, {
            headers: { cookie: user.cookie },
          })
        ).status,
      ).toBe(403);
    });

    it('grants a month through a valid link, counted on the link', async () => {
      const admin = await asAdmin();
      const created = await createInvite(admin, new Date(Date.now() + DAY));
      expect(created.status).toBe(201);
      const invite = (await created.json()) as { id: string; code: string };

      const check = await fetch(`${baseUrl}/api/trial-invites/${invite.code}`);
      expect(check.status).toBe(200);

      const user = await signUpWith(invite.code);
      const status = await billing(user);
      expect(status).toMatchObject({ hasAccess: true, via: 'trial' });
      const days =
        (new Date(status.trialEndsAt as string).getTime() - Date.now()) / DAY;
      expect(days).toBeGreaterThan(27);
      expect(days).toBeLessThan(32);

      const list = (await (
        await fetch(`${baseUrl}/api/admin/trial-invites`, {
          headers: { cookie: admin.cookie },
        })
      ).json()) as { id: string; signUps: number }[];
      expect(list).toEqual([
        expect.objectContaining({ id: invite.id, signUps: 1 }),
      ]);
    });

    it('never gives one account a second free month', async () => {
      const invites = new TrialInviteRepository(prisma);
      const { id: inviteId } = await invites.create(
        randomUUID(),
        new Date(Date.now() + DAY),
      );
      const user = await signUp();
      const first = new Date(Date.now() + 30 * DAY);

      await invites.grantTrial(user.id, inviteId, first);
      await invites.grantTrial(
        user.id,
        inviteId,
        new Date(Date.now() + 60 * DAY),
      );

      expect((await billing(user)).trialEndsAt).toBe(first.toISOString());
    });

    it('signs up without a trial through an expired or unknown link', async () => {
      const admin = await asAdmin();
      const invite = (await (
        await createInvite(admin, new Date(Date.now() + DAY))
      ).json()) as { id: string; code: string };
      expect(
        (
          await fetch(
            `${baseUrl}/api/admin/trial-invites/${invite.id}/expire`,
            {
              method: 'POST',
              headers: { cookie: admin.cookie },
            },
          )
        ).status,
      ).toBe(204);

      const expired = await fetch(
        `${baseUrl}/api/trial-invites/${invite.code}`,
      );
      expect(expired.status).toBe(410);
      expect(((await expired.json()) as { code: string }).code).toBe(
        'trial_invite_expired',
      );
      expect((await fetch(`${baseUrl}/api/trial-invites/nope`)).status).toBe(
        404,
      );

      for (const code of [invite.code, 'nope']) {
        const user = await signUpWith(code);
        expect(await billing(user)).toMatchObject({
          hasAccess: false,
          trialEndsAt: null,
        });
      }
    });

    it('refuses an expiry in the past', async () => {
      const admin = await asAdmin();
      const res = await createInvite(admin, new Date(Date.now() - DAY));
      expect(res.status).toBe(400);
      expect(((await res.json()) as { code: string }).code).toBe(
        'trial_invite_expiry_past',
      );
    });
  });
});
