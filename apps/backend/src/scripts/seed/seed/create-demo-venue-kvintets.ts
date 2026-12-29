import { PrismaService } from '@/core/prisma/prisma.service';
import type { Prisma } from '@/generated/prisma/client';
import { BetterAuth } from '@/shared/auth/providers/better-auth.provider';
import { createDemoKvintets } from './create-demo-kvintets';
import { createUser } from './create-user';

const VENUES = [
  {
    id: 'demo-cafe-lajka',
    name: 'Café Lajka',
    type: 'CAFE',
    features: 'Velké stoly pro pět · Wi-Fi a zásuvky · Tichý zadní salonek',
    openingHours: 'Po–Pá 8:00–22:00, So–Ne 9:00–20:00',
    address: 'Sokolovská 87, Praha 8 – Karlín',
    latitude: 50.0921,
    longitude: 14.4507,
    nearestStop: '4 min od Křižíkovy',
    offer: '−15 % na nápoje',
    monthlyFee: 1500,
  },
  {
    id: 'demo-brno-cafe',
    name: 'Kavárna Pod Petrovem',
    type: 'CAFE',
    features: 'Tichá místnost · Wi-Fi',
    openingHours: '9:00–21:00',
    address: 'Masarykova 10, Brno – střed',
    latitude: 49.1935,
    longitude: 16.6093,
    nearestStop: '3 min od hlavního nádraží',
    offer: '−20 % na kávu',
    monthlyFee: 1200,
  },
  {
    id: 'demo-dilna',
    name: 'Dílna Vinohrady',
    type: 'COWORKING',
    features: 'Zasedačka · Tabule',
    openingHours: '8:00–23:00',
    address: 'Vinohradská 40, Praha 2 – Vinohrady',
    latitude: 50.0755,
    longitude: 14.45,
    nearestStop: '5 min od Náměstí Míru',
    offer: 'První hodina zdarma',
    monthlyFee: 2000,
  },
] satisfies Prisma.PartnerVenueCreateManyInput[];

type VenueGroup = {
  /** Members sign in as `<login>1@venue.example.com` and so on. */
  login: string;
  title: string;
  place: { latitude: number; longitude: number };
  daysAhead: number;
  names: string[];
  /** Already in the chat, with this many "Works for me" votes; two of three decide. */
  suggested?: { venueId: string; votes: number };
  /** The first member has no point on the map. */
  isFirstWithoutPlace?: boolean;
};

const KARLIN = { latitude: 50.0921, longitude: 14.4507 };

const GROUPS: VenueGroup[] = [
  {
    login: 'tip',
    title: 'Ukázka podniků: tip poblíž všech',
    place: KARLIN,
    daysAhead: 3,
    names: ['Klára Tichá', 'Marek Tichý', 'Ivana Malá'],
  },
  {
    login: 'vote',
    title: 'Ukázka podniků: skupina hlasuje',
    place: { latitude: 49.1951, longitude: 16.6068 },
    daysAhead: 3,
    names: ['Jana Brněnská', 'Tomáš Moravec', 'Eva Veselá'],
    suggested: { venueId: 'demo-brno-cafe', votes: 1 },
  },
  {
    login: 'deal',
    title: 'Ukázka podniků: sleva platí dnes',
    place: { latitude: 50.0755, longitude: 14.45 },
    daysAhead: 0,
    names: ['Hana Dvorská', 'David Vlk', 'Nina Horká'],
    suggested: { venueId: 'demo-dilna', votes: 2 },
  },
  {
    login: 'nomap',
    title: 'Ukázka podniků: chybí poloha',
    place: KARLIN,
    daysAhead: 3,
    names: ['Olga Nová', 'Pavel Mapa', 'Zita Lesná'],
    isFirstWithoutPlace: true,
  },
];

const emailOf = (login: string, index: number): string =>
  `${login}${index + 1}@venue.example.com`;

const eveningIn = (days: number): Date => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(20, 0, 0, 0);
  return date;
};

/** Only these groups: a kvintet that anyone else has joined stays. */
async function removeDemoVenueKvintets(prisma: PrismaService): Promise<void> {
  const email = {
    in: GROUPS.flatMap(({ login, names }) =>
      names.map((_, index) => emailOf(login, index)),
    ),
  };
  const kvintets = await prisma.kvintet.findMany({
    where: { members: { some: {}, every: { user: { email } } } },
    select: { id: true },
  });
  const ids = kvintets.map(({ id }) => id);
  await prisma.venueEvent.deleteMany({ where: { kvintetId: { in: ids } } });
  await prisma.kvintet.deleteMany({ where: { id: { in: ids } } });
  await prisma.user.deleteMany({ where: { email } });
}

async function settleDate(
  prisma: PrismaService,
  kvintetId: string,
  userIds: string[],
  startsAt: Date,
): Promise<number> {
  const nextWeek = new Date(startsAt.getTime() + 7 * 86_400_000);
  const poll = await prisma.kvintetPoll.create({
    data: {
      kvintetId,
      createdBy: userIds[0],
      status: 'CLOSED',
      closedAt: new Date(),
      chosenStartsAt: startsAt,
      options: { create: [{ startsAt }, { startsAt: nextWeek }] },
      message: {
        create: { kvintetId, authorId: userIds[0], kind: 'POLL', body: '' },
      },
    },
    include: { options: true },
  });
  const chosen = poll.options.find(
    (option) => option.startsAt.getTime() === startsAt.getTime(),
  );
  if (!chosen) throw new Error('The demo poll has no option for its date');
  await prisma.kvintetPollVote.createMany({
    data: userIds.map((userId) => ({ optionId: chosen.id, kvintetId, userId })),
  });
  await prisma.message.create({
    data: {
      kvintetId,
      kind: 'SYSTEM',
      body: `poll_closed:${startsAt.toISOString()}`,
    },
  });
  return poll.id;
}

async function suggestVenue(
  prisma: PrismaService,
  kvintetId: string,
  pollId: number,
  userIds: string[],
  { venueId, votes }: NonNullable<VenueGroup['suggested']>,
): Promise<void> {
  const isAgreed = votes > userIds.length / 2;
  const place = await prisma.kvintetPlace.create({
    data: {
      kvintetId,
      pollId,
      venueId,
      suggestedBy: userIds[0],
      status: isAgreed ? 'AGREED' : 'VOTING',
      votes: {
        create: userIds
          .slice(0, votes)
          .map((userId) => ({ kvintetId, userId, works: true })),
      },
      message: {
        create: { kvintetId, authorId: userIds[0], kind: 'PLACE', body: '' },
      },
    },
  });
  await prisma.venueEvent.create({
    data: {
      key: `suggested:${pollId}:${venueId}`,
      kind: 'SUGGESTED',
      venueId,
      kvintetId,
    },
  });
  if (isAgreed) {
    await prisma.venueEvent.create({
      data: {
        key: `chosen:${place.id}`,
        kind: 'CHOSEN',
        venueId,
        kvintetId,
      },
    });
  }
}

/**
 * One active kvintet for every state of "Where to meet" (#293). Running it again starts these
 * groups over, which also moves their dates: the discount only works on the day it was seeded.
 */
export async function createDemoVenueKvintets(
  prisma: PrismaService,
  auth: BetterAuth,
): Promise<void> {
  console.log('Creating demo partner venues');

  await removeDemoVenueKvintets(prisma);
  for (const venue of VENUES) {
    await prisma.partnerVenue.upsert({
      where: { id: venue.id },
      create: venue,
      update: venue,
    });
  }

  for (const group of GROUPS) {
    const userIds: string[] = [];
    for (const [index, name] of group.names.entries()) {
      const user = await createUser(prisma, auth, {
        email: emailOf(group.login, index),
        password: 'passwordos',
        name,
        username: `venue_${group.login}${index + 1}`,
      });
      userIds.push(user.id);
    }

    await createDemoKvintets(prisma, [
      {
        title: group.title,
        description: 'Ukázková skupina na vyzkoušení partnerských podniků.',
        categories: ['software-development'],
        active: true,
        votes: userIds.length,
        members: userIds.map((userId) => ({
          userId,
          position: 'backend-developer',
          meetingFrequency: 'WEEKLY',
          teach: ['python'],
          learn: ['sql'],
          interests: ['coffee'],
          radiusKm: 10,
        })),
      },
    ]);
    await prisma.profile.updateMany({
      where: { userId: { in: userIds } },
      data: group.place,
    });
    if (group.isFirstWithoutPlace) {
      await prisma.profile.update({
        where: { userId: userIds[0] },
        data: { latitude: null, longitude: null },
      });
    }

    const { kvintetId } = await prisma.kvintetMember.findUniqueOrThrow({
      where: { userId: userIds[0] },
      select: { kvintetId: true },
    });
    const pollId = await settleDate(
      prisma,
      kvintetId,
      userIds,
      eveningIn(group.daysAhead),
    );
    if (group.suggested) {
      await suggestVenue(prisma, kvintetId, pollId, userIds, group.suggested);
    }
  }
}
