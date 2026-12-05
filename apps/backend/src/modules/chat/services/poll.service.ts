import { Poll } from '@/modules/chat/domain/poll';
import { MessageRepository } from '@/modules/chat/repositories/message.repository';
import { PollRepository } from '@/modules/chat/repositories/poll.repository';
import { ValidationFailedException } from '@/shared/errors/validation.pipe';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

const conflict = (code: string, message: string): ConflictException =>
  new ConflictException({ code, message });

const denied = (
  result: 'not_member' | 'not_active',
): ForbiddenException | ConflictException =>
  result === 'not_member'
    ? new ForbiddenException({
        code: 'forbidden',
        message: 'Caller is not a member of any kvintet',
      })
    : conflict(
        'kvintet_not_active',
        'The kvintet chat opens when the kvintet is active',
      );

const notFound = (): NotFoundException =>
  new NotFoundException({ code: 'poll_not_found', message: 'Poll not found' });

@Injectable()
export class PollService {
  constructor(
    private readonly access: MessageRepository,
    private readonly repository: PollRepository,
  ) {}

  /** Member of an ACTIVE kvintet, or the same errors as the chat routes. */
  private async kvintetOf(userId: string): Promise<string> {
    const access = await this.access.findAccess(userId);
    if (!access) throw denied('not_member');
    if (!access.active) throw denied('not_active');
    return access.kvintetId;
  }

  async get(userId: string, pollId: number): Promise<Poll> {
    const poll = await this.repository.find(
      await this.kvintetOf(userId),
      pollId,
    );
    if (!poll) throw notFound();
    return poll;
  }

  async create(userId: string, startsAt: string[]): Promise<Poll> {
    const dates = startsAt.map((value) => new Date(value));
    const errors = [
      ...(dates.some((date) => date.getTime() <= Date.now())
        ? [{ field: 'options', code: 'mustBeFuture' }]
        : []),
      ...(new Set(dates.map((date) => date.getTime())).size !== dates.length
        ? [{ field: 'options', code: 'arrayUnique' }]
        : []),
    ];
    if (errors.length > 0) throw new ValidationFailedException(errors);

    const kvintetId = await this.kvintetOf(userId);
    const outcome = await this.repository.create(kvintetId, userId, dates);
    if (outcome.result === 'not_member' || outcome.result === 'not_active') {
      throw denied(outcome.result);
    }
    if (outcome.result === 'already_open') {
      throw conflict(
        'poll_already_open',
        'The kvintet already has an open poll',
      );
    }
    return this.get(userId, outcome.pollId);
  }

  async vote(
    userId: string,
    pollId: number,
    optionIds: number[],
  ): Promise<Poll> {
    const kvintetId = await this.kvintetOf(userId);
    const outcome = await this.repository.vote(kvintetId, userId, pollId, [
      ...new Set(optionIds),
    ]);
    if (outcome.result === 'not_member' || outcome.result === 'not_active') {
      throw denied(outcome.result);
    }
    if (outcome.result === 'not_found') throw notFound();
    if (outcome.result === 'closed') {
      throw conflict('poll_closed', 'The poll is already closed');
    }
    if (outcome.result === 'invalid_option') {
      throw new ValidationFailedException([
        { field: 'optionIds', code: 'isOptionOfPoll' },
      ]);
    }
    return this.get(userId, pollId);
  }

  async close(
    userId: string,
    pollId: number,
    optionId?: number,
  ): Promise<Poll> {
    const kvintetId = await this.kvintetOf(userId);
    const outcome = await this.repository.close(
      kvintetId,
      userId,
      pollId,
      optionId,
    );
    if (outcome.result === 'not_member' || outcome.result === 'not_active') {
      throw denied(outcome.result);
    }
    if (outcome.result === 'not_found') throw notFound();
    if (outcome.result === 'closed') {
      throw conflict('poll_closed', 'The poll is already closed');
    }
    if (outcome.result === 'forbidden') {
      throw new ForbiddenException({
        code: 'poll_not_creator',
        message: 'Only the creator can close the poll in its first three days',
      });
    }
    if (outcome.result === 'no_votes') {
      throw conflict('poll_no_votes', 'Nobody has voted yet');
    }
    if (outcome.result === 'invalid_option') {
      throw new ValidationFailedException([
        { field: 'optionId', code: 'isOptionOfPoll' },
      ]);
    }
    if (outcome.result === 'not_leading') {
      throw conflict(
        'poll_option_not_leading',
        'Only a date with the most votes can be chosen',
      );
    }
    return this.get(userId, pollId);
  }
}
