import { createHmac } from 'node:crypto';
import {
  PrismaService,
  type TransactionClient,
} from '@/core/prisma/prisma.service';
import type { KvintetStatus, Prisma } from '@/generated/prisma/client';
import {
  canVoteOnPlace,
  decide,
  HideOutcome,
  isMeetingOver,
  Meeting,
  Place,
  SuggestOutcome,
  VotePlaceOutcome,
} from '@/modules/venue/domain/place';
import {
  MemberPlace,
  MissingLocation,
  missingLocation,
  pickVenue,
  Venue,
  venueStatus,
} from '@/modules/venue/domain/venue';
import { Config } from '@/shared/config/config.service';
import { Injectable } from '@nestjs/common';
import { toPartnership, toVenue, venueSelect } from './venue-row';

type Db = PrismaService | TransactionClient;

const suggestedEvent = (
  kvintetId: string,
  pollId: number,
  venueId: string,
): Prisma.VenueEventCreateManyInput => ({
  key: `suggested:${pollId}:${venueId}`,
  kind: 'SUGGESTED',
  venueId,
  kvintetId,
});
type Denied = { result: 'not_member' } | { result: 'not_active' };

const placeInclude = {
  venue: { select: venueSelect },
  poll: { select: { chosenStartsAt: true } },
  suggester: { select: { id: true, name: true } },
  votes: { select: { userId: true, works: true } },
  kvintet: { select: { _count: { select: { members: true } } } },
} as const satisfies Prisma.KvintetPlaceInclude;

type PlaceRow = Prisma.KvintetPlaceGetPayload<{ include: typeof placeInclude }>;

const toPlace = (row: PlaceRow, now: Date): Place => ({
  id: row.id,
  kvintetId: row.kvintetId,
  pollId: row.pollId,
  status: row.status,
  // Always set: a place is only created for a closed poll, whose date never changes.
  startsAt: row.poll.chosenStartsAt ?? row.createdAt,
  createdAt: row.createdAt,
  venue: toVenue(row.venue),
  isPartner: venueStatus(toPartnership(row.venue), now) === 'ACTIVE',
  suggestedBy: row.suggester,
  votes: row.votes,
  memberCount: row.kvintet._count.members,
});

/**
 * Partner venues as a kvintet sees them. Every write locks the kvintet row first and re-checks the
 * caller, exactly like the date poll, so votes serialise with each other and with Leave and the
 * place card's chat message gets its id in commit order.
 */
@Injectable()
export class PlaceRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: Config,
  ) {}

  async findAccess(
    userId: string,
  ): Promise<{ kvintetId: string; active: boolean } | null> {
    const member = await this.prisma.kvintetMember.findUnique({
      where: { userId },
      select: { kvintet: { select: { id: true, status: true } } },
    });
    return (
      member && {
        kvintetId: member.kvintet.id,
        active: member.kvintet.status === 'ACTIVE',
      }
    );
  }

  /** The date of the newest closed poll; null when there is none or its day is over. */
  async findMeeting(
    kvintetId: string,
    now: Date,
    db: Db = this.prisma,
  ): Promise<Meeting | null> {
    const poll = await db.kvintetPoll.findFirst({
      where: { kvintetId, status: 'CLOSED', chosenStartsAt: { not: null } },
      orderBy: { id: 'desc' },
      select: { id: true, chosenStartsAt: true },
    });
    if (!poll?.chosenStartsAt || isMeetingOver(poll.chosenStartsAt, now)) {
      return null;
    }
    const earlier = await db.kvintetPoll.count({
      where: { kvintetId, id: { lt: poll.id }, chosenStartsAt: { lt: now } },
    });
    return {
      pollId: poll.id,
      startsAt: poll.chosenStartsAt,
      isFirst: earlier === 0,
    };
  }

  /** The tip for a meeting; a venue the group turned down for it is left out. */
  async findVenue(
    kvintetId: string,
    pollId: number,
    now: Date,
    db: Db = this.prisma,
  ): Promise<Venue | null> {
    const { venues, members } = await this.findCandidates(
      kvintetId,
      pollId,
      now,
      db,
    );
    return pickVenue(venues, members);
  }

  /** Asked only when there is no tip: whether a member's missing place is the reason. */
  async findMissingLocation(
    kvintetId: string,
    pollId: number,
    userId: string,
    now: Date,
  ): Promise<MissingLocation | null> {
    const { venues, members } = await this.findCandidates(
      kvintetId,
      pollId,
      now,
      this.prisma,
    );
    return missingLocation(venues, members, userId);
  }

  private async findCandidates(
    kvintetId: string,
    pollId: number,
    now: Date,
    db: Db,
  ): Promise<{
    venues: Venue[];
    members: (MemberPlace & { userId: string })[];
  }> {
    const [venues, members] = await Promise.all([
      db.partnerVenue.findMany({
        where: {
          paused: false,
          endedAt: null,
          // A declined card becomes REPLACED once the next venue is suggested.
          places: {
            none: { pollId, status: { in: ['DECLINED', 'REPLACED'] } },
          },
        },
        select: venueSelect,
      }),
      db.kvintetMember.findMany({
        where: { kvintetId },
        select: {
          userId: true,
          user: {
            select: {
              profile: {
                select: { latitude: true, longitude: true, radiusKm: true },
              },
            },
          },
        },
      }),
    ]);
    const active = venues.filter(
      (row) => venueStatus(toPartnership(row), now) === 'ACTIVE',
    );
    return {
      venues: active.map(toVenue),
      members: members.map(({ userId, user }) => ({
        userId,
        latitude: user.profile?.latitude ?? null,
        longitude: user.profile?.longitude ?? null,
        radiusKm: user.profile?.radiusKm ?? null,
      })),
    };
  }

  /** The card that counts for a meeting: replaced ones do not. */
  async findCurrentPlace(
    pollId: number,
    now: Date,
    db: Db = this.prisma,
  ): Promise<Place | null> {
    const row = await db.kvintetPlace.findFirst({
      where: { pollId, status: { not: 'REPLACED' } },
      orderBy: { id: 'desc' },
      include: placeInclude,
    });
    return row && toPlace(row, now);
  }

  async findPlace(
    kvintetId: string,
    id: number,
    now: Date,
    db: Db = this.prisma,
  ): Promise<Place | null> {
    const row = await db.kvintetPlace.findFirst({
      where: { id, kvintetId },
      include: placeInclude,
    });
    return row && toPlace(row, now);
  }

  async findHidden(pollId: number): Promise<{ name: string | null } | null> {
    const row = await this.prisma.venueTipHidden.findUnique({
      where: { pollId },
      select: { user: { select: { name: true } } },
    });
    return row && { name: row.user?.name ?? null };
  }

  async setHidden(
    kvintetId: string,
    userId: string,
    hidden: boolean,
    now: Date,
  ): Promise<HideOutcome> {
    return this.prisma.$transaction(async (tx) => {
      const denied = await this.lock(tx, kvintetId, userId);
      if (denied) return denied;
      const meeting = await this.findMeeting(kvintetId, now, tx);
      if (!meeting) return { result: 'no_meeting' };

      const { pollId } = meeting;
      if (hidden) {
        // Whoever hid it first stays named.
        await tx.venueTipHidden.createMany({
          data: { pollId, hiddenBy: userId },
          skipDuplicates: true,
        });
      } else {
        await tx.venueTipHidden.deleteMany({ where: { pollId } });
      }
      return { result: 'done' };
    });
  }

  /** Posts the place card. A declined card, or one whose venue is no longer a partner, is replaced. */
  async suggest(
    kvintetId: string,
    userId: string,
    venueId: string,
    now: Date,
  ): Promise<SuggestOutcome> {
    return this.prisma.$transaction(async (tx) => {
      const denied = await this.lock(tx, kvintetId, userId);
      if (denied) return denied;
      const meeting = await this.findMeeting(kvintetId, now, tx);
      if (!meeting) return { result: 'no_meeting' };

      const { pollId } = meeting;
      const current = await this.findCurrentPlace(pollId, now, tx);
      if (
        current?.status === 'AGREED' ||
        (current?.status === 'VOTING' && current.isPartner)
      ) {
        return { result: 'already_suggested' };
      }
      // The server picks the venue; the client only says which one its button showed.
      const venue = await this.findVenue(kvintetId, pollId, now, tx);
      if (venue?.id !== venueId) return { result: 'not_available' };

      await tx.kvintetPlace.updateMany({
        where: { pollId, status: { not: 'REPLACED' } },
        data: { status: 'REPLACED' },
      });
      const place = await tx.kvintetPlace.create({
        data: { kvintetId, pollId, venueId, suggestedBy: userId },
      });
      await tx.message.create({
        data: {
          kvintetId,
          authorId: userId,
          kind: 'PLACE',
          body: '',
          placeId: place.id,
        },
      });
      // After a declined card the page offers the next venue without counting it.
      await tx.venueEvent.createMany({
        data: suggestedEvent(kvintetId, pollId, venueId),
        skipDuplicates: true,
      });
      return { result: 'created', placeId: place.id };
    });
  }

  async vote(
    kvintetId: string,
    userId: string,
    placeId: number,
    works: boolean | null,
    now: Date,
  ): Promise<VotePlaceOutcome> {
    return this.prisma.$transaction(async (tx) => {
      const denied = await this.lock(tx, kvintetId, userId);
      if (denied) return denied;
      const place = await this.findPlace(kvintetId, placeId, now, tx);
      if (!place) return { result: 'not_found' };
      if (!canVoteOnPlace(place, now)) return { result: 'closed' };

      const votes = place.votes.filter((vote) => vote.userId !== userId);
      if (works === null) {
        await tx.kvintetPlaceVote.deleteMany({ where: { placeId, userId } });
      } else {
        await tx.kvintetPlaceVote.upsert({
          where: { placeId_userId: { placeId, userId } },
          create: { placeId, kvintetId, userId, works },
          update: { works },
        });
        votes.push({ userId, works });
      }
      const status = decide(votes, place.memberCount);
      if (status !== 'VOTING') {
        await tx.kvintetPlace.update({
          where: { id: placeId },
          data: { status },
        });
      }
      if (status === 'AGREED') {
        await tx.venueEvent.createMany({
          data: {
            key: `chosen:${placeId}`,
            kind: 'CHOSEN',
            venueId: place.venue.id,
            kvintetId,
          },
          skipDuplicates: true,
        });
      }
      return { result: 'voted' };
    });
  }

  /** Counts a venue once per kvintet and meeting date, however often the card is opened. */
  async recordSuggested(
    kvintetId: string,
    pollId: number,
    venueId: string,
  ): Promise<void> {
    await this.prisma.venueEvent.createMany({
      data: suggestedEvent(kvintetId, pollId, venueId),
      skipDuplicates: true,
    });
  }

  /** Counts a discount once per member and meeting. The key is an HMAC, so the row names nobody. */
  async recordDiscountShown(place: Place, userId: string): Promise<void> {
    const key = createHmac('sha256', this.config.betterAuthSecret)
      .update(`venue-discount:${place.id}:${userId}`)
      .digest('hex');
    await this.prisma.venueEvent.createMany({
      data: {
        key: `discount:${key}`,
        kind: 'DISCOUNT_SHOWN',
        venueId: place.venue.id,
        kvintetId: place.kvintetId,
      },
      skipDuplicates: true,
    });
  }

  private async lock(
    tx: TransactionClient,
    kvintetId: string,
    userId: string,
  ): Promise<Denied | null> {
    const rows = await tx.$queryRaw<{ status: KvintetStatus }[]>`
      SELECT "status" FROM "kvintet" WHERE "id" = ${kvintetId}::uuid FOR UPDATE`;
    if (rows.length === 0) return { result: 'not_member' };

    const member = await tx.kvintetMember.findUnique({
      where: { userId },
      select: { kvintetId: true },
    });
    if (member?.kvintetId !== kvintetId) return { result: 'not_member' };
    if (rows[0].status !== 'ACTIVE') return { result: 'not_active' };
    return null;
  }
}
