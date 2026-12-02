import {
  PrismaService,
  type TransactionClient,
} from '@/core/prisma/prisma.service';
import type { KvintetStatus } from '@/generated/prisma/client';
import {
  ClosePollOutcome,
  CreatePollOutcome,
  Poll,
  POLL_CLOSED_PREFIX,
  PollOption,
  VotePollOutcome,
} from '@/modules/chat/domain/poll';
import { Injectable } from '@nestjs/common';

type Denied = { result: 'not_member' } | { result: 'not_active' };

/**
 * Every write locks the kvintet row first (like sending a message), then re-checks that the
 * caller is still a member of an ACTIVE kvintet: the guard alone is not enough because a
 * concurrent Leave can pass it. Votes and leaving therefore serialise, and the poll's chat
 * message gets its id in commit order.
 */
@Injectable()
export class PollRepository {
  constructor(private readonly prisma: PrismaService) {}

  async find(kvintetId: string, pollId: number): Promise<Poll | null> {
    return this.load(this.prisma, kvintetId, pollId);
  }

  async create(
    kvintetId: string,
    userId: string,
    startsAt: Date[],
  ): Promise<CreatePollOutcome> {
    return this.prisma.$transaction(async (tx) => {
      const denied = await this.lock(tx, kvintetId, userId);
      if (denied) return denied;

      const open = await tx.kvintetPoll.count({
        where: { kvintetId, status: 'OPEN' },
      });
      if (open > 0) return { result: 'already_open' };

      const poll = await tx.kvintetPoll.create({
        data: {
          kvintetId,
          createdBy: userId,
          options: { create: startsAt.map((date) => ({ startsAt: date })) },
        },
      });
      await tx.message.create({
        data: {
          kvintetId,
          authorId: userId,
          kind: 'POLL',
          body: '',
          pollId: poll.id,
        },
      });
      return { result: 'created', pollId: poll.id };
    });
  }

  /** Replaces the caller's ticks on the poll with `optionIds` (none = withdraw all). */
  async vote(
    kvintetId: string,
    userId: string,
    pollId: number,
    optionIds: number[],
  ): Promise<VotePollOutcome> {
    return this.prisma.$transaction(async (tx) => {
      const denied = await this.lock(tx, kvintetId, userId);
      if (denied) return denied;

      const poll = await tx.kvintetPoll.findFirst({
        where: { id: pollId, kvintetId },
        include: { options: { select: { id: true } } },
      });
      if (!poll) return { result: 'not_found' };
      if (poll.status !== 'OPEN') return { result: 'closed' };
      const valid = new Set(poll.options.map((option) => option.id));
      if (!optionIds.every((id) => valid.has(id))) {
        return { result: 'invalid_option' };
      }

      await tx.kvintetPollVote.deleteMany({
        where: { userId, option: { pollId } },
      });
      await tx.kvintetPollVote.createMany({
        data: optionIds.map((optionId) => ({ optionId, userId, kvintetId })),
      });

      // Everyone has voted: close it unless the top is tied, then the creator picks the date.
      const current = await this.load(tx, kvintetId, pollId);
      if (current && current.votedCount === current.memberCount) {
        const leaders = this.leaders(current);
        if (leaders.length === 1) {
          await this.closeWith(tx, kvintetId, current, leaders[0]);
        }
      }
      return { result: 'voted' };
    });
  }

  async close(
    kvintetId: string,
    userId: string,
    pollId: number,
    optionId?: number,
  ): Promise<ClosePollOutcome> {
    return this.prisma.$transaction(async (tx) => {
      const denied = await this.lock(tx, kvintetId, userId);
      if (denied) return denied;

      const poll = await this.load(tx, kvintetId, pollId);
      if (!poll) return { result: 'not_found' };
      if (poll.status !== 'OPEN') return { result: 'closed' };
      if (poll.createdBy !== userId && poll.creatorIsMember) {
        return { result: 'forbidden' };
      }
      if (poll.votedCount === 0) return { result: 'no_votes' };

      // On a tie the closer names the date; without a name the earlier one wins.
      let chosen: PollOption | undefined;
      if (optionId !== undefined) {
        chosen = poll.options.find((option) => option.id === optionId);
        if (!chosen) return { result: 'invalid_option' };
        if (!this.leaders(poll).includes(chosen)) {
          return { result: 'not_leading' };
        }
      }
      await this.closeWith(
        tx,
        kvintetId,
        poll,
        chosen ?? this.leaders(poll)[0],
      );
      return { result: 'done' };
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

  /** Most votes wins, the earlier date on a tie. The caller made sure at least one vote exists. */
  /** The options with the most votes, earliest first. */
  private leaders(poll: Poll): PollOption[] {
    const sorted = [...poll.options].sort(
      (a, b) =>
        b.voterIds.length - a.voterIds.length ||
        a.startsAt.getTime() - b.startsAt.getTime(),
    );
    return sorted.filter(
      (option) => option.voterIds.length === sorted[0].voterIds.length,
    );
  }

  private async closeWith(
    tx: TransactionClient,
    kvintetId: string,
    poll: Poll,
    winner: PollOption,
  ): Promise<void> {
    await tx.kvintetPoll.update({
      where: { id: poll.id },
      data: {
        status: 'CLOSED',
        closedAt: new Date(),
        chosenStartsAt: winner.startsAt,
      },
    });
    await tx.message.create({
      data: {
        kvintetId,
        kind: 'SYSTEM',
        body: `${POLL_CLOSED_PREFIX}${winner.startsAt.toISOString()}`,
      },
    });
  }

  private async load(
    db: PrismaService | TransactionClient,
    kvintetId: string,
    pollId: number,
  ): Promise<Poll | null> {
    const poll = await db.kvintetPoll.findFirst({
      where: { id: pollId, kvintetId },
      include: {
        options: {
          orderBy: { startsAt: 'asc' },
          include: {
            votes: { select: { userId: true }, orderBy: { createdAt: 'asc' } },
          },
        },
      },
    });
    if (!poll) return null;

    const members = await db.kvintetMember.findMany({
      where: { kvintetId },
      select: { userId: true },
    });
    const memberIds = new Set(members.map((member) => member.userId));
    const voters = new Set(
      poll.options.flatMap((option) => option.votes.map((v) => v.userId)),
    );
    return {
      id: poll.id,
      status: poll.status,
      createdBy: poll.createdBy,
      creatorIsMember: poll.createdBy !== null && memberIds.has(poll.createdBy),
      createdAt: poll.createdAt,
      chosenStartsAt: poll.chosenStartsAt,
      options: poll.options.map((option) => ({
        id: option.id,
        startsAt: option.startsAt,
        voterIds: option.votes.map((vote) => vote.userId),
      })),
      memberCount: memberIds.size,
      votedCount: voters.size,
    };
  }
}
