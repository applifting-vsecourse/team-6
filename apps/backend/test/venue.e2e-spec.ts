import { PrismaService } from '@/core/prisma/prisma.service';
import { PHOTO_MAX_BYTES } from '@/modules/venue/domain/image';
import { INestApplication } from '@nestjs/common';
import { createTestApp } from './create-test-app';
import { signedInUser, type SignedInUser as Member } from './sign-in';

jest.mock('@/core/email/render', () => ({
  renderEmail: (): Promise<string> => Promise.resolve(''),
}));

type PlaceBody = {
  id: number;
  status: string;
  worksCount: number;
  elsewhereCount: number;
  myVote: boolean | null;
  canVote: boolean;
  isDiscountOpen: boolean;
  votesNeeded: number;
  venue: Record<string, unknown>;
};

type CardBody = {
  meeting: { startsAt: string; isFirst: boolean } | null;
  venue: { id: string } | null;
  hidden: { name: string | null } | null;
  place: PlaceBody | null;
  missingLocation: 'me' | 'others' | null;
};

const PRAGUE = { latitude: 50.0755, longitude: 14.4378 };

const FORM = {
  name: 'Café Lajka',
  type: 'CAFE',
  address: 'Sokolovská 87, Praha 8 – Karlín',
  latitude: 50.0921,
  longitude: 14.4507,
  offer: '−15 % on drinks',
  paused: false,
};

const SECRET = {
  monthlyFee: 1500,
  contactName: 'Contact Person',
  contactEmail: 'partner@example.com',
  contactPhone: '+420 123 456 789',
  note: 'Internal note',
};

const png = (width: number, height: number): Uint8Array<ArrayBuffer> => {
  const data = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(data);
  data.write('IHDR', 12, 'latin1');
  data.writeUInt32BE(width, 16);
  data.writeUInt32BE(height, 20);
  return new Uint8Array(data);
};

describe('partner venues against a real Postgres', () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;
  let members: Member[];
  let kvintetId: string;
  let counter = 0;

  beforeAll(async () => {
    ({ app, baseUrl } = await createTestApp());
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE "user", "kvintet", "partner_venue" CASCADE`;
    members = [];
    for (let i = 0; i < 5; i++) {
      const member = await signedInUser(
        prisma,
        `venue-user-${++counter}`,
        true,
      );
      await prisma.profile.update({
        where: { userId: member.id },
        data: { ...PRAGUE, radiusKm: 10 },
      });
      members.push(member);
    }
    const kvintet = await prisma.kvintet.create({
      data: {
        title: 'Venue kvintet',
        description: 'A kvintet used by the venue tests',
        status: 'ACTIVE',
        members: { create: members.map(({ id }) => ({ userId: id })) },
      },
    });
    kvintetId = kvintet.id;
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

  const addVenue = (over: object = {}): Promise<{ id: string }> =>
    prisma.partnerVenue.create({
      data: { ...FORM, type: 'CAFE', ...SECRET, ...over },
    });

  const settleDate = (daysAhead = 3): Promise<{ id: number }> =>
    prisma.kvintetPoll.create({
      data: {
        kvintetId,
        createdBy: members[0].id,
        status: 'CLOSED',
        chosenStartsAt: new Date(Date.now() + daysAhead * 86_400_000),
      },
    });

  const card = async (member = members[0]): Promise<CardBody> => {
    const res = await call(member, 'GET', '/kvintets/mine/venue');
    expect(res.status).toBe(200);
    return (await res.json()) as CardBody;
  };

  const suggest = (venueId: string, member = members[0]): Promise<Response> =>
    call(member, 'POST', '/kvintets/mine/places', { venueId });

  const suggested = async (venueId: string): Promise<PlaceBody> => {
    const res = await suggest(venueId);
    expect(res.status).toBe(201);
    return (await res.json()) as PlaceBody;
  };

  const vote = (
    member: Member,
    id: number,
    works: boolean | null,
  ): Promise<Response> =>
    call(member, 'PUT', `/kvintets/mine/places/${id}/vote`, { works });

  const voteAll = async (
    id: number,
    works: boolean,
    voters: Member[],
  ): Promise<PlaceBody> => {
    let last: Response | undefined;
    for (const voter of voters) last = await vote(voter, id, works);
    expect(last?.status).toBe(200);
    return (await last!.json()) as PlaceBody;
  };

  const codeOf = async (res: Response): Promise<string> =>
    ((await res.json()) as { code: string }).code;

  describe('the tip', () => {
    it('appears once a date is set, without anything about the partnership', async () => {
      const { id } = await addVenue();
      expect(await card()).toEqual({
        meeting: null,
        venue: null,
        hidden: null,
        place: null,
        missingLocation: null,
      });

      await settleDate();
      const res = await call(members[0], 'GET', '/kvintets/mine/venue');
      const text = await res.text();

      expect((JSON.parse(text) as CardBody).venue?.id).toBe(id);
      expect((JSON.parse(text) as CardBody).meeting?.isFirst).toBe(true);
      for (const secret of Object.values(SECRET)) {
        expect(text).not.toContain(String(secret));
      }
      expect(text).not.toMatch(/monthlyFee|contact|note|partnerFrom|paused/);
    });

    it('needs the venue to be within the distance of every member', async () => {
      await addVenue();
      await settleDate();
      await prisma.profile.update({
        where: { userId: members[4].id },
        data: { radiusKm: 1 },
      });

      expect((await card()).venue).toBeNull();
    });

    it('says when a missing location is the reason, without naming anyone', async () => {
      await addVenue();
      await settleDate();
      await prisma.profile.update({
        where: { userId: members[4].id },
        data: { latitude: null, longitude: null },
      });

      expect(await card(members[4])).toMatchObject({
        venue: null,
        missingLocation: 'me',
      });
      const res = await call(members[0], 'GET', '/kvintets/mine/venue');
      const text = await res.text();
      expect((JSON.parse(text) as CardBody).missingLocation).toBe('others');
      expect(text).not.toContain(members[4].id);

      await prisma.profile.update({
        where: { userId: members[4].id },
        data: PRAGUE,
      });
      expect(await card()).toMatchObject({
        venue: { name: FORM.name },
        missingLocation: null,
      });
    });

    it.each([
      ['paused', { paused: true }],
      ['ended', { endedAt: new Date() }],
      ['past its last day', { partnerUntil: new Date('2020-01-01') }],
      ['not started yet', { partnerFrom: new Date('2999-01-01') }],
    ])('leaves out a venue that is %s', async (_name, over) => {
      await addVenue(over);
      await settleDate();

      expect((await card()).venue).toBeNull();
    });

    it('is gone when the date has passed', async () => {
      await addVenue();
      await settleDate(-2);

      expect((await card()).meeting).toBeNull();
    });

    it('counts a kvintet once per meeting, however many members look', async () => {
      await addVenue();
      await settleDate();
      await Promise.all(members.map((member) => card(member)));

      expect(
        await prisma.venueEvent.count({ where: { kind: 'SUGGESTED' } }),
      ).toBe(1);
    });

    it('is hidden for the whole group until someone shows it again or a new date is set', async () => {
      await addVenue();
      await settleDate();
      const hide = (hidden: boolean): Promise<Response> =>
        call(members[1], 'PUT', '/kvintets/mine/venue/hidden', { hidden });

      expect((await hide(true)).status).toBe(204);
      const hiddenCard = await card(members[2]);
      expect(hiddenCard.venue).toBeNull();
      expect(hiddenCard.hidden?.name).toEqual(expect.any(String));

      expect((await hide(false)).status).toBe(204);
      expect((await card()).venue).not.toBeNull();

      await hide(true);
      await settleDate(5);
      expect((await card()).venue).not.toBeNull();
    });
  });

  describe('the place card', () => {
    it('is a chat message, unread for the others', async () => {
      const venue = await addVenue();
      await settleDate();
      const place = await suggested(venue.id);

      expect(place).toMatchObject({
        status: 'VOTING',
        votesNeeded: 3,
        worksCount: 0,
        canVote: true,
      });
      const list = await call(members[1], 'GET', '/kvintets/mine/messages');
      expect(await list.json()).toEqual([
        expect.objectContaining({ kind: 'PLACE', placeId: place.id, body: '' }),
      ]);
      const unread = await call(
        members[1],
        'GET',
        '/kvintets/mine/messages/unread',
      );
      expect(await unread.json()).toMatchObject({ count: 1 });
    });

    it('exists once, even when two members suggest at the same time', async () => {
      const venue = await addVenue();
      await settleDate();
      const results = await Promise.all([
        suggest(venue.id, members[0]),
        suggest(venue.id, members[1]),
      ]);

      expect(results.map(({ status }) => status).sort()).toEqual([201, 409]);
      expect(await prisma.message.count({ where: { kind: 'PLACE' } })).toBe(1);
    });

    it('refuses a venue the kvintet was not shown', async () => {
      await addVenue();
      const far = await addVenue({ latitude: 49.195, longitude: 16.608 });
      await settleDate();
      const res = await suggest(far.id);

      expect(res.status).toBe(409);
      expect(await codeOf(res)).toBe('venue_not_available');
    });

    it('lets votes change until three agree, then closes', async () => {
      const venue = await addVenue();
      await settleDate();
      const { id } = await suggested(venue.id);

      await vote(members[0], id, false);
      const changed = await vote(members[0], id, true);
      expect(await changed.json()).toMatchObject({
        worksCount: 1,
        elsewhereCount: 0,
        myVote: true,
        status: 'VOTING',
      });
      const agreed = await voteAll(id, true, [members[1], members[2]]);
      expect(agreed).toMatchObject({ status: 'AGREED', canVote: false });

      const late = await vote(members[3], id, false);
      expect(late.status).toBe(409);
      expect(await codeOf(late)).toBe('place_closed');
      expect((await card()).place?.status).toBe('AGREED');
      expect(await prisma.venueEvent.count({ where: { kind: 'CHOSEN' } })).toBe(
        1,
      );
    });

    it('lets a member take a vote back while the group is voting', async () => {
      const venue = await addVenue();
      await settleDate();
      const { id } = await suggested(venue.id);
      await voteAll(id, true, [members[0], members[1]]);

      const taken = await vote(members[0], id, null);
      expect(taken.status).toBe(200);
      expect(await taken.json()).toMatchObject({
        worksCount: 1,
        myVote: null,
        status: 'VOTING',
      });
      // Nothing to take back is fine too, but a missing answer is not.
      expect((await vote(members[4], id, null)).status).toBe(200);
      const missing = await call(
        members[0],
        'PUT',
        `/kvintets/mine/places/${id}/vote`,
        {},
      );
      expect(missing.status).toBe(400);

      await voteAll(id, true, [members[2], members[3]]);
      const late = await vote(members[1], id, null);
      expect(await codeOf(late)).toBe('place_closed');
    });

    it('is not offered again for the meeting after three prefer somewhere else', async () => {
      const venue = await addVenue();
      await settleDate();
      const { id } = await suggested(venue.id);
      expect((await suggest(venue.id)).status).toBe(409);

      const declined = await voteAll(id, false, members.slice(0, 3));
      expect(declined.status).toBe('DECLINED');
      expect(await card()).toMatchObject({
        venue: null,
        place: { status: 'DECLINED' },
      });
      expect(await codeOf(await suggest(venue.id))).toBe('venue_not_available');

      // The next closest one takes over.
      const second = await addVenue({ latitude: 50.1 });
      expect((await card()).venue?.id).toBe(second.id);
      const next = await suggested(second.id);
      const old = await call(members[0], 'GET', `/kvintets/mine/places/${id}`);
      expect(await old.json()).toMatchObject({ status: 'REPLACED' });
      expect(
        await prisma.venueEvent.count({
          where: { kind: 'SUGGESTED', venueId: second.id },
        }),
      ).toBe(1);

      // Turning that one down does not bring the first one back; a new date does.
      await voteAll(next.id, false, members.slice(0, 3));
      expect((await card()).venue).toBeNull();
      await settleDate(5);
      expect((await card()).venue?.id).toBe(venue.id);
    });

    it('stops the vote, but not an agreement, when the venue is paused', async () => {
      const venue = await addVenue();
      await settleDate(0);
      const { id } = await suggested(venue.id);
      await prisma.partnerVenue.update({
        where: { id: venue.id },
        data: { paused: true },
      });

      const stopped = await call(
        members[0],
        'GET',
        `/kvintets/mine/places/${id}`,
      );
      expect(await stopped.json()).toMatchObject({
        status: 'PARTNER_ENDED',
        canVote: false,
      });
      expect((await vote(members[0], id, true)).status).toBe(409);

      await prisma.partnerVenue.update({
        where: { id: venue.id },
        data: { paused: false },
      });
      await voteAll(id, true, members.slice(0, 3));
      await prisma.partnerVenue.update({
        where: { id: venue.id },
        data: { paused: true },
      });
      expect((await card()).place).toMatchObject({
        status: 'AGREED',
        isDiscountOpen: true,
      });
    });

    it('is closed to another kvintet', async () => {
      const venue = await addVenue();
      await settleDate();
      const { id } = await suggested(venue.id);
      const stranger = await signedInUser(
        prisma,
        `venue-user-${++counter}`,
        true,
      );
      await prisma.kvintet.create({
        data: {
          title: 'Other',
          description: 'Another kvintet',
          status: 'ACTIVE',
          members: { create: { userId: stranger.id } },
        },
      });

      const read = await call(stranger, 'GET', `/kvintets/mine/places/${id}`);
      expect(read.status).toBe(404);
      expect((await vote(stranger, id, true)).status).toBe(404);
    });
  });

  describe('the discount', () => {
    const agreedPlace = async (daysAhead: number): Promise<number> => {
      const venue = await addVenue();
      await settleDate(daysAhead);
      const { id } = await suggested(venue.id);
      await voteAll(id, true, members.slice(0, 3));
      return id;
    };
    const show = (member: Member, id: number): Promise<Response> =>
      call(member, 'POST', `/kvintets/mine/places/${id}/discount-shown`);

    it('is counted once per member on the meeting day, without naming them', async () => {
      const id = await agreedPlace(0);
      expect((await show(members[0], id)).status).toBe(204);
      expect((await show(members[0], id)).status).toBe(204);
      expect((await show(members[4], id)).status).toBe(204);

      const events = await prisma.venueEvent.findMany({
        where: { kind: 'DISCOUNT_SHOWN' },
      });
      expect(events).toHaveLength(2);
      for (const { id: userId } of members) {
        expect(JSON.stringify(events)).not.toContain(userId);
      }
    });

    it('is closed before the meeting day', async () => {
      const id = await agreedPlace(3);
      const res = await show(members[0], id);

      expect(res.status).toBe(409);
      expect(await codeOf(res)).toBe('discount_not_open');
    });
  });

  describe('the admin', () => {
    let admin: Member;

    beforeEach(async () => {
      admin = await signedInUser(prisma, `venue-admin-${++counter}`, true);
      await prisma.user.update({
        where: { id: admin.id },
        data: { role: 'admin' },
      });
    });

    it('adds a venue, keeps empty fields null and reads it back', async () => {
      const res = await call(admin, 'POST', '/admin/venues', {
        ...FORM,
        ...SECRET,
        website: '  ',
        partnerFrom: '2026-01-01',
        partnerUntil: '2999-06-30',
      });
      expect(res.status).toBe(201);
      expect(await res.json()).toMatchObject({
        ...FORM,
        ...SECRET,
        website: null,
        partnerFrom: '2026-01-01',
        partnerUntil: '2999-06-30',
        status: 'ACTIVE',
        monthNumbers: { suggested: 0, chosen: 0, discountsShown: 0 },
      });
    });

    it.each([
      ['name', { name: ' ' }],
      ['offer', { offer: 'x'.repeat(41) }],
      ['website', { website: 'javascript:alert(1)' }],
      ['contactEmail', { contactEmail: 'nobody' }],
      ['partnerFrom', { partnerFrom: '2026-02-31' }],
      [
        'partnerUntil',
        { partnerFrom: '2026-06-30', partnerUntil: '2026-01-01' },
      ],
    ])('names the wrong field: %s', async (field, over) => {
      const res = await call(admin, 'POST', '/admin/venues', {
        ...FORM,
        ...over,
      });
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({
        code: 'validation_failed',
        errors: [{ field }],
      });
    });

    it('pauses, resumes, ends and renews, and keeps the numbers', async () => {
      const { id } = await addVenue();
      await settleDate();
      await card();
      const status = async (): Promise<unknown> =>
        (
          (await (await call(admin, 'GET', `/admin/venues/${id}`)).json()) as {
            status: string;
          }
        ).status;
      const act = async (action: string): Promise<void> => {
        const res = await call(admin, 'POST', `/admin/venues/${id}/${action}`);
        expect(res.status).toBe(204);
      };

      await act('pause');
      expect(await status()).toBe('PAUSED');
      await act('resume');
      expect(await status()).toBe('ACTIVE');
      await act('end');
      expect(await status()).toBe('ENDED');

      const overview = await call(admin, 'GET', '/admin/venues');
      expect(await overview.json()).toMatchObject({
        venues: [{ id, status: 'ENDED', numbers: { suggested: 1 } }],
        summary: {
          active: 0,
          ended: 1,
          suggestedThisMonth: 1,
          kvintetsThisMonth: 1,
          monthlyIncome: 0,
        },
      });

      expect(
        (await call(admin, 'PUT', `/admin/venues/${id}`, FORM)).status,
      ).toBe(200);
      expect(await status()).toBe('ACTIVE');
    });

    it('sets a photo members can load, and refuses a small or fake one', async () => {
      const { id } = await addVenue();
      const upload = (data: BlobPart): Promise<Response> => {
        const body = new FormData();
        body.append('photo', new Blob([data], { type: 'image/png' }), 'a.png');
        return fetch(`${baseUrl}/api/admin/venues/${id}/photo`, {
          method: 'PUT',
          headers: { cookie: admin.cookie },
          body,
        });
      };

      expect(await codeOf(await upload('<svg/>'))).toBe('venue_photo_type');
      expect(await codeOf(await upload(png(400, 300)))).toBe(
        'venue_photo_small',
      );
      const picture = png(1200, 900);
      expect((await upload(picture)).status).toBe(204);

      const photo = await call(members[0], 'GET', `/venues/${id}/photo?v=1`);
      expect(photo.status).toBe(200);
      expect(photo.headers.get('content-type')).toBe('image/png');
      expect(photo.headers.get('cross-origin-resource-policy')).toBe(
        'same-site',
      );
      expect(new Uint8Array(await photo.arrayBuffer())).toEqual(picture);
    });

    it('refuses a photo over the limit and a request without one', async () => {
      const { id } = await addVenue();
      const upload = (data?: BlobPart): Promise<Response> => {
        const body = new FormData();
        body.append('other', 'x');
        if (data) body.append('photo', new Blob([data]), 'a.png');
        return fetch(`${baseUrl}/api/admin/venues/${id}/photo`, {
          method: 'PUT',
          headers: { cookie: admin.cookie },
          body,
        });
      };

      const missing = await upload();
      expect(missing.status).toBe(400);
      expect(await codeOf(missing)).toBe('venue_photo_type');
      expect((await upload(new Uint8Array(PHOTO_MAX_BYTES + 1))).status).toBe(
        413,
      );
      expect(await prisma.partnerVenuePhoto.count()).toBe(0);
    });

    it('removes a photo, and does not know an unknown venue', async () => {
      const { id } = await addVenue();
      await prisma.partnerVenuePhoto.create({
        data: {
          venueId: id,
          mimeType: 'image/png',
          data: png(1200, 900),
          updatedAt: new Date(),
        },
      });

      const remove = (venueId: string): Promise<Response> =>
        call(admin, 'DELETE', `/admin/venues/${venueId}/photo`);
      expect((await remove(id)).status).toBe(204);
      expect(await prisma.partnerVenuePhoto.count()).toBe(0);

      const unknown = await remove('no-such-venue');
      expect(unknown.status).toBe(404);
      expect(await codeOf(unknown)).toBe('venue_not_found');
    });
  });
});
