import { createHmac, randomBytes } from 'node:crypto';
import { PrismaService } from '@/core/prisma/prisma.service';
import { INestApplication } from '@nestjs/common';
import { createTestApp } from './create-test-app';

jest.mock('@/core/email/render', () => ({
  renderEmail: () => Promise.resolve(''),
}));

type Member = { id: string; cookie: string };
type PollBody = {
  id: number;
  status: 'OPEN' | 'CLOSED';
  canClose: boolean;
  chosenStartsAt: string | null;
  votedCount: number;
  memberCount: number;
  options: {
    id: number;
    startsAt: string;
    voterIds: string[];
    mine: boolean;
  }[];
};

const inDays = (days: number, hour = 18): string => {
  const date = new Date(Date.now() + days * 86_400_000);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
};

describe('date poll against a real Postgres', () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;
  let counter = 0;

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

  const call = (
    member: Member | null,
    method: string,
    path: string,
    body?: unknown,
  ): Promise<Response> =>
    fetch(`${baseUrl}/api${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(member ? { cookie: member.cookie } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  // Sign-up and sign-in are rate limited (5 and 10 a minute), so sessions are written
  // straight to the database with the cookie BetterAuth signs: HMAC-SHA256 over the token.
  const signUp = async (onboarded = true): Promise<Member> => {
    const n = ++counter;
    const now = new Date();
    const user = await prisma.user.create({
      data: {
        id: `poll-user-${n}`,
        name: `Member ${n}`,
        email: `member${n}@example.com`,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      },
    });
    const token = randomBytes(24).toString('hex');
    await prisma.session.create({
      data: {
        id: `poll-session-${n}`,
        token,
        userId: user.id,
        expiresAt: new Date(now.getTime() + 86_400_000),
        createdAt: now,
        updatedAt: now,
      },
    });
    if (onboarded) {
      await prisma.profile.create({
        data: { userId: user.id, onboardingCompletedAt: now },
      });
    }
    const signature = createHmac('sha256', process.env.BETTER_AUTH_SECRET ?? '')
      .update(token)
      .digest('base64');
    return {
      id: user.id,
      cookie: `better-auth.session_token=${encodeURIComponent(`${token}.${signature}`)}`,
    };
  };

  const kvintetOf = async (
    members: Member[],
    status: 'ACTIVE' | 'FORMING' = 'ACTIVE',
  ): Promise<string> => {
    const category = await prisma.category.findFirstOrThrow();
    const kvintet = await prisma.kvintet.create({
      data: {
        title: 'Poll kvintet',
        description: 'A kvintet used by the poll tests',
        status,
        categories: { create: { categoryId: category.id } },
        members: { create: members.map(({ id }) => ({ userId: id })) },
      },
    });
    return kvintet.id;
  };

  const five = async (): Promise<Member[]> =>
    Promise.all([1, 2, 3, 4, 5].map(() => signUp()));

  // Seeded directly: POST /polls is throttled (20 a minute) and the "create" tests cover the route.
  const createPoll = async (member: Member): Promise<PollBody> => {
    const { kvintetId } = await prisma.kvintetMember.findUniqueOrThrow({
      where: { userId: member.id },
    });
    const poll = await prisma.kvintetPoll.create({
      data: {
        kvintetId,
        createdBy: member.id,
        options: {
          create: [3, 4, 5].map((days) => ({ startsAt: inDays(days) })),
        },
      },
    });
    await prisma.message.create({
      data: {
        kvintetId,
        authorId: member.id,
        kind: 'POLL',
        body: '',
        pollId: poll.id,
      },
    });
    const res = await call(member, 'GET', `/kvintets/mine/polls/${poll.id}`);
    expect(res.status).toBe(200);
    return (await res.json()) as PollBody;
  };

  const vote = (
    member: Member,
    poll: PollBody,
    optionIndexes: number[],
  ): Promise<Response> =>
    call(member, 'PUT', `/kvintets/mine/polls/${poll.id}/votes`, {
      optionIds: optionIndexes.map((index) => poll.options[index].id),
    });

  describe('create', () => {
    it('posts the poll as a chat message of kind POLL', async () => {
      const members = await five();
      const kvintetId = await kvintetOf(members);

      const created = await call(members[0], 'POST', '/kvintets/mine/polls', {
        options: [inDays(3), inDays(4), inDays(5)],
      });
      expect(created.status).toBe(201);
      const poll = (await created.json()) as PollBody;

      expect(poll.status).toBe('OPEN');
      expect(poll.canClose).toBe(true);
      expect(poll.options).toHaveLength(3);
      expect(poll.memberCount).toBe(5);
      const message = await prisma.message.findFirstOrThrow({
        where: { kvintetId, kind: 'POLL' },
      });
      expect(message).toMatchObject({
        pollId: poll.id,
        authorId: members[0].id,
        body: '',
      });
      const list = await call(members[1], 'GET', '/kvintets/mine/messages');
      const messages = (await list.json()) as {
        kind: string;
        pollId: number;
      }[];
      expect(messages.find((m) => m.kind === 'POLL')?.pollId).toBe(poll.id);
    });

    it('counts the new poll as unread for the others, not for the creator', async () => {
      const members = await five();
      await kvintetOf(members);
      await createPoll(members[0]);

      const unread = async (member: Member): Promise<number> =>
        (
          (await (
            await call(member, 'GET', '/kvintets/mine/messages/unread')
          ).json()) as { count: number }
        ).count;

      expect(await unread(members[1])).toBe(1);
      expect(await unread(members[0])).toBe(0);
    });

    it('rejects fewer than 2 or more than 5 options, past dates and duplicates', async () => {
      const members = await five();
      await kvintetOf(members);
      const post = (options: string[]): Promise<Response> =>
        call(members[0], 'POST', '/kvintets/mine/polls', { options });

      expect((await post([inDays(2)])).status).toBe(400);
      expect(
        (await post([1, 2, 3, 4, 5, 6].map((d) => inDays(d)))).status,
      ).toBe(400);
      expect((await post([inDays(-1), inDays(2)])).status).toBe(400);
      expect((await post([inDays(2), inDays(2)])).status).toBe(400);
      expect(await prisma.kvintetPoll.count()).toBe(0);
    });

    it('allows only one open poll, even when two members start one at once', async () => {
      const members = await five();
      await kvintetOf(members);

      const results = await Promise.all(
        [members[0], members[1]].map((member) =>
          call(member, 'POST', '/kvintets/mine/polls', {
            options: [inDays(2), inDays(3)],
          }),
        ),
      );

      expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
      expect(await prisma.kvintetPoll.count()).toBe(1);
      expect(await prisma.message.count({ where: { kind: 'POLL' } })).toBe(1);
    });

    it('answers a forming kvintet with 409 kvintet_not_active', async () => {
      const members = await Promise.all([signUp(), signUp(), signUp()]);
      await kvintetOf(members, 'FORMING');

      const res = await call(members[0], 'POST', '/kvintets/mine/polls', {
        options: [inDays(2), inDays(3)],
      });

      expect(res.status).toBe(409);
      expect(await res.json()).toMatchObject({ code: 'kvintet_not_active' });
    });

    it('answers a non-member with 403 and no session with 401', async () => {
      const members = await five();
      await kvintetOf(members);
      const outsider = await signUp();
      const poll = await createPoll(members[0]);
      const options = { options: [inDays(2), inDays(3)] };

      expect(
        (await call(outsider, 'POST', '/kvintets/mine/polls', options)).status,
      ).toBe(403);
      expect(
        (await call(outsider, 'GET', `/kvintets/mine/polls/${poll.id}`)).status,
      ).toBe(403);
      expect((await vote(outsider, poll, [0])).status).toBe(403);
      expect(
        (await call(outsider, 'POST', `/kvintets/mine/polls/${poll.id}/close`))
          .status,
      ).toBe(403);
      expect(
        (await call(null, 'POST', '/kvintets/mine/polls', options)).status,
      ).toBe(401);
    });

    it("never shows another kvintet's poll", async () => {
      const members = await five();
      await kvintetOf(members);
      const poll = await createPoll(members[0]);
      const others = await five();
      await kvintetOf(others);

      const res = await call(
        others[0],
        'GET',
        `/kvintets/mine/polls/${poll.id}`,
      );

      expect(res.status).toBe(404);
      expect(await res.json()).toMatchObject({ code: 'poll_not_found' });
    });
  });

  describe('poll id', () => {
    it('answers an id beyond the integer range with 404 poll_not_found, never a 500', async () => {
      const members = await five();
      await kvintetOf(members);
      const huge = 2_147_483_648;

      const responses = await Promise.all([
        call(members[0], 'GET', `/kvintets/mine/polls/${huge}`),
        call(members[0], 'PUT', `/kvintets/mine/polls/${huge}/votes`, {
          optionIds: [],
        }),
        call(members[0], 'POST', `/kvintets/mine/polls/${huge}/close`),
      ]);

      for (const res of responses) {
        expect(res.status).toBe(404);
        expect(await res.json()).toMatchObject({ code: 'poll_not_found' });
      }
    });
  });

  describe('vote', () => {
    it('ticks several options and shows them as mine, with voters', async () => {
      const members = await five();
      await kvintetOf(members);
      const poll = await createPoll(members[0]);

      const res = await vote(members[1], poll, [0, 2]);

      expect(res.status).toBe(200);
      const body = (await res.json()) as PollBody;
      expect(body.options.map((o) => o.mine)).toEqual([true, false, true]);
      expect(body.options[0].voterIds).toEqual([members[1].id]);
      expect(body.votedCount).toBe(1);
      const other = (await (
        await call(members[0], 'GET', `/kvintets/mine/polls/${poll.id}`)
      ).json()) as PollBody;
      expect(other.options.map((o) => o.mine)).toEqual([false, false, false]);
    });

    it('changes and withdraws a vote', async () => {
      const members = await five();
      await kvintetOf(members);
      const poll = await createPoll(members[0]);
      await vote(members[1], poll, [0]);

      const changed = (await (
        await vote(members[1], poll, [1])
      ).json()) as PollBody;
      expect(changed.options.map((o) => o.voterIds.length)).toEqual([0, 1, 0]);

      const withdrawn = (await (
        await vote(members[1], poll, [])
      ).json()) as PollBody;
      expect(withdrawn.votedCount).toBe(0);
      expect(await prisma.kvintetPollVote.count()).toBe(0);
    });

    it('rejects an option of another poll', async () => {
      const members = await five();
      await kvintetOf(members);
      const poll = await createPoll(members[0]);

      const res = await call(
        members[1],
        'PUT',
        `/kvintets/mine/polls/${poll.id}/votes`,
        {
          optionIds: [999999],
        },
      );

      expect(res.status).toBe(400);
    });

    it('closes by itself when every member has voted, with the leading date', async () => {
      const members = await five();
      const kvintetId = await kvintetOf(members);
      const poll = await createPoll(members[0]);
      await vote(members[0], poll, [1]);
      await vote(members[1], poll, [1, 2]);
      await vote(members[2], poll, [2]);
      await vote(members[3], poll, [1]);

      const last = (await (
        await vote(members[4], poll, [0])
      ).json()) as PollBody;

      expect(last.status).toBe('CLOSED');
      expect(last.chosenStartsAt).toBe(poll.options[1].startsAt);
      const line = await prisma.message.findFirstOrThrow({
        where: {
          kvintetId,
          kind: 'SYSTEM',
          body: { startsWith: 'poll_closed:' },
        },
      });
      expect(line.body).toBe(`poll_closed:${poll.options[1].startsAt}`);
      expect((await vote(members[0], poll, [0])).status).toBe(409);
    });
  });

  describe('close', () => {
    it('lets the creator confirm the leading date; on a tie without a choice the earlier one wins', async () => {
      const members = await five();
      await kvintetOf(members);
      const poll = await createPoll(members[0]);
      await vote(members[1], poll, [2]);
      await vote(members[2], poll, [1]);

      const res = await call(
        members[0],
        'POST',
        `/kvintets/mine/polls/${poll.id}/close`,
      );

      expect(res.status).toBe(200);
      const body = (await res.json()) as PollBody;
      expect(body.status).toBe('CLOSED');
      expect(body.chosenStartsAt).toBe(poll.options[1].startsAt);
      expect(body.canClose).toBe(false);
    });

    it('on a tie the creator picks the date, and only a leading one is accepted', async () => {
      const members = await five();
      await kvintetOf(members);
      const poll = await createPoll(members[0]);
      await vote(members[1], poll, [1]);
      await vote(members[2], poll, [2]);
      const close = (optionId: number): Promise<Response> =>
        call(members[0], 'POST', `/kvintets/mine/polls/${poll.id}/close`, {
          optionId,
        });

      expect(await (await close(poll.options[0].id)).json()).toMatchObject({
        code: 'poll_option_not_leading',
      });
      expect((await close(999999)).status).toBe(400);
      const res = await close(poll.options[2].id);

      expect(res.status).toBe(200);
      expect(((await res.json()) as PollBody).chosenStartsAt).toBe(
        poll.options[2].startsAt,
      );
    });

    it('does not close by itself when everyone has voted and the top is tied', async () => {
      const members = await five();
      await kvintetOf(members);
      const poll = await createPoll(members[0]);
      await vote(members[0], poll, [0]);
      await vote(members[1], poll, [0]);
      await vote(members[2], poll, [1]);
      await vote(members[3], poll, [1]);

      const last = (await (
        await vote(members[4], poll, [2])
      ).json()) as PollBody;

      expect(last.votedCount).toBe(5);
      expect(last.status).toBe('OPEN');
    });

    it('is refused for another member, for a poll without votes and when repeated', async () => {
      const members = await five();
      await kvintetOf(members);
      const poll = await createPoll(members[0]);
      const close = (member: Member): Promise<Response> =>
        call(member, 'POST', `/kvintets/mine/polls/${poll.id}/close`);

      expect(await (await close(members[1])).json()).toMatchObject({
        code: 'poll_not_creator',
      });
      expect(await (await close(members[0])).json()).toMatchObject({
        code: 'poll_no_votes',
      });
      await vote(members[1], poll, [0]);
      expect((await close(members[0])).status).toBe(200);
      expect((await close(members[0])).status).toBe(409);
    });

    it('lets any remaining member close it once the creator has left', async () => {
      const members = await five();
      await kvintetOf(members);
      const poll = await createPoll(members[0]);
      await vote(members[1], poll, [0]);
      expect(
        (await call(members[0], 'DELETE', '/kvintets/mine/membership')).status,
      ).toBe(200);

      const view = (await (
        await call(members[1], 'GET', `/kvintets/mine/polls/${poll.id}`)
      ).json()) as PollBody;
      expect(view.canClose).toBe(true);
      const res = await call(
        members[2],
        'POST',
        `/kvintets/mine/polls/${poll.id}/close`,
      );

      expect(res.status).toBe(200);
    });
  });

  describe('vote against leave', () => {
    it('never leaves a vote of a member who left, whichever request wins', async () => {
      for (let round = 0; round < 5; round++) {
        const members = await five();
        const kvintetId = await kvintetOf(members);
        // Written directly: creating polls through the API would hit its rate limit.
        const row = await prisma.kvintetPoll.create({
          data: {
            kvintetId,
            createdBy: members[0].id,
            options: {
              create: [inDays(3), inDays(4)].map((d) => ({ startsAt: d })),
            },
          },
          include: { options: true },
        });
        const poll = {
          id: row.id,
          options: row.options.map((o) => ({ id: o.id })),
        } as PollBody;

        const [voted, left] = await Promise.all([
          vote(members[4], poll, [0, 1]),
          call(members[4], 'DELETE', '/kvintets/mine/membership'),
        ]);

        expect(left.status).toBe(200);
        expect([200, 403]).toContain(voted.status);
        expect(
          await prisma.kvintetPollVote.count({
            where: { userId: members[4].id },
          }),
        ).toBe(0);
        const view = (await (
          await call(members[0], 'GET', `/kvintets/mine/polls/${poll.id}`)
        ).json()) as PollBody;
        expect(view.memberCount).toBe(4);
        expect(view.votedCount).toBe(0);
      }
    });
  });
});
