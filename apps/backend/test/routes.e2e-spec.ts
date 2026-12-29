import { PrismaService } from '@/core/prisma/prisma.service';
import { AdminGuard } from '@/shared/auth/guards/admin.guard';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import { INestApplication, RequestMethod } from '@nestjs/common';
import { ModulesContainer } from '@nestjs/core';
import { createTestApp } from './create-test-app';
import { signedInUser, type SignedInUser } from './sign-in';

jest.mock('@/core/email/render', () => ({
  renderEmail: (): Promise<string> => Promise.resolve(''),
}));

/** Who may call a route. Each one needs everything the one before it needs; `admin` stands apart. */
type Access = 'public' | 'signed in' | 'onboarded' | 'member' | 'admin';

type Scene = {
  /** Signed in, has not finished onboarding. */
  newcomer: SignedInUser;
  /** Onboarded, in no kvintet. */
  outsider: SignedInUser;
  /** In a FORMING kvintet of three. */
  voter: SignedInUser;
  /** In an ACTIVE kvintet, and started its open poll. */
  member: SignedInUser;
  admin: SignedInUser;
  formingId: string;
  pollId: number;
  optionId: number;
  /** A trial link that is still valid. */
  invite: { id: string; code: string };
  /** A partner venue with a photo. */
  venueId: string;
  /** The place card on which the member's kvintet agreed, for a meeting today. */
  placeId: number;
};

type RouteCase = {
  route: string;
  access: Access;
  /** The happy path: who calls it, with what, and the status they get. */
  as?: 'newcomer' | 'outsider' | 'voter' | 'member' | 'admin';
  status: number;
  params?: (scene: Scene) => Record<string, string | number>;
  body?: (scene: Scene) => unknown;
};

const inDays = (days: number): string =>
  new Date(Date.now() + days * 86_400_000).toISOString();

const poll = ({ pollId }: Scene): { id: number } => ({ id: pollId });
const place = ({ placeId }: Scene): { id: number } => ({ id: placeId });
const venue = ({ venueId }: Scene): { id: string } => ({ id: venueId });

const VENUE = {
  name: 'Route café',
  type: 'CAFE' as const,
  address: 'Sokolovská 87, Praha',
  latitude: 50.0921,
  longitude: 14.4507,
  offer: '−15 % on drinks',
};

// Every route of the API. A test below fails when one is missing here.
const ROUTES: RouteCase[] = [
  { route: 'GET /', access: 'public', status: 200 },
  { route: 'GET /health', access: 'public', status: 200 },
  { route: 'GET /reference', access: 'public', status: 200 },
  { route: 'GET /kvintets/forming-preview', access: 'public', status: 200 },
  {
    route: 'GET /trial-invites/:code',
    access: 'public',
    status: 200,
    params: ({ invite }) => ({ code: invite.code }),
  },

  {
    route: 'GET /me/profile',
    access: 'signed in',
    as: 'newcomer',
    status: 200,
  },
  {
    route: 'PUT /me/profile',
    access: 'signed in',
    as: 'newcomer',
    status: 200,
    body: () => ({ note: 'Hello' }),
  },
  {
    route: 'POST /me/profile/tour-completed',
    access: 'signed in',
    as: 'outsider',
    status: 200,
  },
  { route: 'DELETE /me', access: 'signed in', as: 'newcomer', status: 200 },
  {
    route: 'GET /me/student',
    access: 'signed in',
    as: 'newcomer',
    status: 200,
  },
  {
    route: 'POST /me/student/email',
    access: 'signed in',
    as: 'newcomer',
    status: 204,
    body: () => ({ email: 'route@cuni.cz' }),
  },
  {
    route: 'POST /me/student/email/confirm',
    access: 'signed in',
    as: 'newcomer',
    // No code was mailed: the route is there and its rule holds. Confirming is in student.e2e-spec.ts.
    status: 400,
    body: () => ({ code: '000000' }),
  },
  {
    route: 'POST /kvintets/preview',
    access: 'signed in',
    as: 'newcomer',
    status: 200,
    body: () => ({ weekdays: true }),
  },
  {
    route: 'GET /me/billing',
    access: 'signed in',
    as: 'newcomer',
    status: 200,
  },
  {
    route: 'GET /billing/price',
    access: 'signed in',
    as: 'newcomer',
    // `billing_disabled`: there are no Stripe keys here, and no test may reach Stripe.
    status: 404,
  },
  {
    route: 'PUT /me/billing/demo',
    access: 'signed in',
    as: 'newcomer',
    // `billing_demo_off`: an admin has to switch it on first.
    status: 404,
    body: () => ({ state: 'ACTIVE' }),
  },

  {
    route: 'GET /kvintets/membership',
    access: 'onboarded',
    as: 'outsider',
    status: 200,
  },
  {
    route: 'GET /kvintets/feed',
    access: 'onboarded',
    as: 'outsider',
    status: 200,
  },
  {
    route: 'POST /kvintets',
    access: 'onboarded',
    as: 'outsider',
    status: 201,
    body: () => ({
      title: 'A new kvintet',
      description: 'Started by the route test',
      categorySlugs: ['languages'],
    }),
  },
  {
    route: 'POST /kvintets/:id/members',
    access: 'onboarded',
    as: 'outsider',
    status: 204,
    params: ({ formingId }) => ({ id: formingId }),
  },
  {
    route: 'GET /kvintets/mine',
    access: 'onboarded',
    as: 'member',
    status: 200,
  },

  {
    route: 'POST /kvintets/mine/vote',
    access: 'member',
    as: 'voter',
    status: 200,
  },
  {
    route: 'POST /kvintets/mine/begins-seen',
    access: 'member',
    as: 'member',
    status: 204,
  },
  {
    route: 'DELETE /kvintets/mine/membership',
    access: 'member',
    as: 'member',
    status: 200,
  },
  {
    route: 'GET /kvintets/mine/messages',
    access: 'member',
    as: 'member',
    status: 200,
  },
  {
    route: 'GET /kvintets/mine/messages/unread',
    access: 'member',
    as: 'member',
    status: 200,
  },
  {
    route: 'POST /kvintets/mine/messages/read',
    access: 'member',
    as: 'member',
    status: 204,
    body: () => ({ lastMessageId: 1 }),
  },
  {
    route: 'POST /kvintets/mine/messages',
    access: 'member',
    as: 'member',
    status: 201,
    body: () => ({ body: 'Hello' }),
  },
  {
    route: 'POST /kvintets/mine/polls',
    access: 'member',
    as: 'member',
    // One is open already: the route is there and its rule holds. Creating is in poll.e2e-spec.ts.
    status: 409,
    body: () => ({ options: [inDays(3), inDays(4)] }),
  },
  {
    route: 'GET /kvintets/mine/polls/:id',
    access: 'member',
    as: 'member',
    status: 200,
    params: poll,
  },
  {
    route: 'PUT /kvintets/mine/polls/:id/votes',
    access: 'member',
    as: 'member',
    status: 200,
    params: poll,
    body: ({ optionId }) => ({ optionIds: [optionId] }),
  },
  {
    route: 'POST /kvintets/mine/polls/:id/close',
    access: 'member',
    as: 'member',
    status: 200,
    params: poll,
    body: ({ optionId }) => ({ optionId }),
  },

  {
    route: 'GET /kvintets/mine/venue',
    access: 'member',
    as: 'member',
    status: 200,
  },
  {
    route: 'PUT /kvintets/mine/venue/hidden',
    access: 'member',
    as: 'member',
    status: 204,
    body: () => ({ hidden: true }),
  },
  {
    route: 'POST /kvintets/mine/places',
    access: 'member',
    as: 'member',
    // The group has agreed already: the route is there and its rule holds. See venue.e2e-spec.ts.
    status: 409,
    body: ({ venueId }) => ({ venueId }),
  },
  {
    route: 'GET /kvintets/mine/places/:id',
    access: 'member',
    as: 'member',
    status: 200,
    params: place,
  },
  {
    route: 'PUT /kvintets/mine/places/:id/vote',
    access: 'member',
    as: 'member',
    // Decided already, as above.
    status: 409,
    params: place,
    body: () => ({ works: true }),
  },
  {
    route: 'POST /kvintets/mine/places/:id/discount-shown',
    access: 'member',
    as: 'member',
    status: 204,
    params: place,
  },
  {
    route: 'GET /venues/:id/photo',
    access: 'signed in',
    as: 'newcomer',
    status: 200,
    params: venue,
  },

  { route: 'GET /admin/venues', access: 'admin', as: 'admin', status: 200 },
  {
    route: 'POST /admin/venues',
    access: 'admin',
    as: 'admin',
    status: 201,
    body: () => ({ ...VENUE, paused: false }),
  },
  {
    route: 'GET /admin/venues/:id',
    access: 'admin',
    as: 'admin',
    status: 200,
    params: venue,
  },
  {
    route: 'PUT /admin/venues/:id',
    access: 'admin',
    as: 'admin',
    status: 200,
    params: venue,
    body: () => ({ ...VENUE, paused: true }),
  },
  {
    route: 'PUT /admin/venues/:id/photo',
    access: 'admin',
    as: 'admin',
    // No file: the route is there and its rule holds. Uploading is in venue.e2e-spec.ts.
    status: 400,
    params: venue,
  },
  {
    route: 'DELETE /admin/venues/:id/photo',
    access: 'admin',
    as: 'admin',
    status: 204,
    params: venue,
  },
  {
    route: 'POST /admin/venues/:id/pause',
    access: 'admin',
    as: 'admin',
    status: 204,
    params: venue,
  },
  {
    route: 'POST /admin/venues/:id/resume',
    access: 'admin',
    as: 'admin',
    status: 204,
    params: venue,
  },
  {
    route: 'POST /admin/venues/:id/end',
    access: 'admin',
    as: 'admin',
    status: 204,
    params: venue,
  },
  { route: 'GET /admin/stats', access: 'admin', as: 'admin', status: 200 },
  {
    route: 'GET /admin/export/:dataset',
    access: 'admin',
    as: 'admin',
    status: 200,
    params: () => ({ dataset: 'feed' }),
  },
  {
    route: 'GET /admin/trial-invites',
    access: 'admin',
    as: 'admin',
    status: 200,
  },
  {
    route: 'POST /admin/trial-invites',
    access: 'admin',
    as: 'admin',
    status: 201,
    body: () => ({ expiresAt: inDays(7) }),
  },
  {
    route: 'POST /admin/trial-invites/:id/expire',
    access: 'admin',
    as: 'admin',
    status: 204,
    params: ({ invite }) => ({ id: invite.id }),
  },
  {
    route: 'GET /admin/billing-demo',
    access: 'admin',
    as: 'admin',
    status: 200,
  },
  {
    route: 'POST /admin/billing-demo',
    access: 'admin',
    as: 'admin',
    status: 204,
    body: ({ newcomer }) => ({ email: `${newcomer.id}@example.com` }),
  },
  {
    route: 'DELETE /admin/billing-demo/:userId',
    access: 'admin',
    as: 'admin',
    status: 204,
    params: ({ newcomer }) => ({ userId: newcomer.id }),
  },
];

const guarded = ROUTES.filter(({ access }) => access !== 'public');

describe('every route over HTTP', () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;
  let scene: Scene;

  beforeAll(async () => {
    ({ app, baseUrl } = await createTestApp());
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE "user", "kvintet", "trial_invite", "partner_venue" CASCADE`;
    const user = (name: string, onboarded = true): Promise<SignedInUser> =>
      signedInUser(prisma, `route-${name}`, onboarded);
    const newcomer = await user('newcomer', false);
    const outsider = await user('outsider');
    const admin = await user('admin');
    await prisma.user.update({
      where: { id: admin.id },
      data: { role: 'admin' },
    });

    const voter = await user('voter');
    const others = [await user('voter2'), await user('voter3')];
    const text = { title: 'Route kvintet', description: 'For the route test' };
    const forming = await prisma.kvintet.create({
      data: {
        ...text,
        members: { create: [voter, ...others].map(({ id }) => ({ userId: id })) },
      },
    });

    const member = await user('member');
    const peer = await user('peer');
    const active = await prisma.kvintet.create({
      data: {
        ...text,
        status: 'ACTIVE',
        activatedAt: new Date(),
        members: { create: [{ userId: member.id }, { userId: peer.id }] },
      },
    });
    const { id: pollId, options } = await prisma.kvintetPoll.create({
      data: {
        kvintetId: active.id,
        createdBy: member.id,
        options: {
          create: [{ startsAt: inDays(1) }, { startsAt: inDays(2) }],
        },
      },
      include: { options: true },
    });
    const optionId = options[0].id;
    await prisma.kvintetPollVote.create({
      data: { optionId, kvintetId: active.id, userId: member.id },
    });

    const { id: venueId } = await prisma.partnerVenue.create({
      data: {
        ...VENUE,
        photo: {
          create: {
            mimeType: 'image/png',
            data: new Uint8Array([1]),
            updatedAt: new Date(),
          },
        },
      },
    });
    const settled = await prisma.kvintetPoll.create({
      data: {
        kvintetId: active.id,
        createdBy: member.id,
        status: 'CLOSED',
        chosenStartsAt: new Date(),
      },
    });
    const { id: placeId } = await prisma.kvintetPlace.create({
      data: {
        kvintetId: active.id,
        pollId: settled.id,
        venueId,
        status: 'AGREED',
      },
    });

    const invite = await prisma.trialInvite.create({
      data: { code: 'route-invite', expiresAt: inDays(7) },
    });

    scene = {
      newcomer,
      outsider,
      voter,
      member,
      admin,
      formingId: forming.id,
      pollId,
      optionId,
      invite,
      venueId,
      placeId,
    };
  });

  const call = (
    { route, params, body }: RouteCase,
    caller?: SignedInUser,
  ): Promise<Response> => {
    const [method, pattern] = route.split(' ');
    const path = Object.entries(params?.(scene) ?? {}).reduce(
      (result, [name, value]) => result.replace(`:${name}`, String(value)),
      pattern,
    );
    return fetch(`${baseUrl}/api${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(caller ? { cookie: caller.cookie } : {}),
      },
      body: body ? JSON.stringify(body(scene)) : undefined,
    });
  };

  /** What Nest has registered, with the guards that apply to each route. */
  const registeredRoutes = (): { route: string; guards: unknown[] }[] =>
    [...app.get(ModulesContainer).values()]
      .flatMap((module) => [...module.controllers.values()])
      .flatMap(({ metatype }) => {
        const controller = metatype as new () => object;
        const prefix = Reflect.getMetadata('path', controller) as string;
        const handlers = Object.getOwnPropertyDescriptors(controller.prototype);
        return Object.values(handlers)
          .map(({ value }) => value as object)
          .filter(
            (handler) =>
              typeof handler === 'function' &&
              Reflect.hasMetadata('method', handler),
          )
          .map((handler) => {
            const method = Reflect.getMetadata('method', handler) as number;
            const path = [prefix, Reflect.getMetadata('path', handler)]
              .join('/')
              .split('/')
              .filter(Boolean)
              .join('/');
            return {
              route: `${RequestMethod[method]} /${path}`,
              guards: [controller, handler].flatMap(
                (target) =>
                  (Reflect.getMetadata('__guards__', target) ??
                    []) as unknown[],
              ),
            };
          });
      });

  it('is listed here, so a new route cannot go untested', () => {
    expect(
      registeredRoutes()
        .map(({ route }) => route)
        .sort(),
    ).toEqual(ROUTES.map(({ route }) => route).sort());
  });

  it('has a guard that asks for a session, unless it is meant to be public', () => {
    const open = registeredRoutes()
      .filter(
        ({ guards }) =>
          !guards.includes(AuthenticatedUserGuard) &&
          !guards.includes(AdminGuard),
      )
      .map(({ route }) => route);

    expect(open.sort()).toEqual(
      ROUTES.filter(({ access }) => access === 'public')
        .map(({ route }) => route)
        .sort(),
    );
  });

  it.each(ROUTES)('$route answers $status', async (routeCase) => {
    const caller = routeCase.as && scene[routeCase.as];

    expect((await call(routeCase, caller)).status).toBe(routeCase.status);
  });

  it.each(guarded)('$route answers 401 without a session', async (routeCase) => {
    expect((await call(routeCase)).status).toBe(401);
  });

  it.each(
    guarded.filter(({ access }) => access === 'onboarded' || access === 'member'),
  )('$route answers 403 before onboarding is finished', async (routeCase) => {
    const response = await call(routeCase, scene.newcomer);

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      code: 'ONBOARDING_REQUIRED',
    });
  });

  it.each([
    ...guarded
      .filter(({ access }) => access === 'member')
      .map((routeCase) => ({ ...routeCase, who: 'someone in no kvintet' })),
    ...guarded
      .filter(({ access }) => access === 'admin')
      .map((routeCase) => ({ ...routeCase, who: 'someone who is no admin' })),
  ])('$route answers 403 to $who', async (routeCase) => {
    expect((await call(routeCase, scene.outsider)).status).toBe(403);
  });
});
