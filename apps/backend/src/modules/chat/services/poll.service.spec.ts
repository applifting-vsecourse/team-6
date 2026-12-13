import { Poll } from '@/modules/chat/domain/poll';
import { MessageRepository } from '@/modules/chat/repositories/message.repository';
import { PollRepository } from '@/modules/chat/repositories/poll.repository';
import { PollService } from '@/modules/chat/services/poll.service';
import { ValidationFailedException } from '@/shared/errors/validation.pipe';
import {
  ConflictException,
  ForbiddenException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { mock, type MockProxy } from 'jest-mock-extended';

const poll: Poll = {
  id: 3,
  status: 'OPEN',
  createdBy: 'u1',
  creatorIsMember: true,
  createdAt: new Date(),
  chosenStartsAt: null,
  options: [],
  memberCount: 5,
  votedCount: 0,
};
const inDays = (days: number): string =>
  new Date(Date.now() + days * 86_400_000).toISOString();

const responseOf = async (promise: Promise<unknown>): Promise<unknown> =>
  ((await promise.catch((e: unknown) => e)) as HttpException).getResponse();

// The leading-date rule (most votes, earlier date on a tie), the auto-close when everyone has
// voted and the "creator left" close rule run inside the repository's transaction and are covered
// against Postgres in test/poll.e2e-spec.ts. This spec covers what the service decides and maps.
describe('PollService', () => {
  const setup = (
    access: { kvintetId: string; active: boolean } | null = {
      kvintetId: 'k1',
      active: true,
    },
  ): {
    repository: MockProxy<PollRepository>;
    service: PollService;
  } => {
    const messages = mock<MessageRepository>();
    messages.findAccess.mockResolvedValue(access);
    const repository = mock<PollRepository>();
    repository.find.mockResolvedValue(poll);
    return { repository, service: new PollService(messages, repository) };
  };

  it('refuses a caller outside a kvintet with 403 and a forming kvintet with kvintet_not_active', async () => {
    await expect(setup(null).service.close('u1', 3)).rejects.toThrow(
      ForbiddenException,
    );

    const forming = setup({ kvintetId: 'k1', active: false }).service;
    expect(await responseOf(forming.get('u1', 3))).toMatchObject({
      code: 'kvintet_not_active',
    });
  });

  it('creates a poll from future dates and returns it', async () => {
    const { repository, service } = setup();
    repository.create.mockResolvedValue({ result: 'created', pollId: 3 });
    const dates = [inDays(2), inDays(3)];

    await expect(service.create('u1', dates)).resolves.toBe(poll);
    expect(repository.create).toHaveBeenCalledWith('k1', 'u1', [
      new Date(dates[0]),
      new Date(dates[1]),
    ]);
  });

  it('rejects past and duplicate dates before touching the database', async () => {
    const { repository, service } = setup();

    await expect(service.create('u1', [inDays(-1), inDays(2)])).rejects.toThrow(
      ValidationFailedException,
    );
    // One string twice: two `inDays` calls can fall in different milliseconds.
    const date = inDays(2);
    await expect(service.create('u1', [date, date])).rejects.toThrow(
      ValidationFailedException,
    );
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('maps a second open poll to poll_already_open', async () => {
    const { repository, service } = setup();
    repository.create.mockResolvedValue({ result: 'already_open' });

    expect(
      await responseOf(service.create('u1', [inDays(2), inDays(3)])),
    ).toMatchObject({ code: 'poll_already_open' });
  });

  it('de-duplicates the ticked options and maps the vote outcomes', async () => {
    const { repository, service } = setup();
    repository.vote.mockResolvedValueOnce({ result: 'voted' });
    await service.vote('u1', 3, [1, 1, 2]);
    expect(repository.vote).toHaveBeenCalledWith('k1', 'u1', 3, [1, 2]);

    repository.vote.mockResolvedValueOnce({ result: 'closed' });
    await expect(service.vote('u1', 3, [1])).rejects.toThrow(ConflictException);
    repository.vote.mockResolvedValueOnce({ result: 'not_found' });
    await expect(service.vote('u1', 3, [1])).rejects.toThrow(NotFoundException);
    repository.vote.mockResolvedValueOnce({ result: 'invalid_option' });
    await expect(service.vote('u1', 3, [9])).rejects.toThrow(
      ValidationFailedException,
    );
  });

  it('maps the close outcomes: not creator 403, nobody voted 409, already closed 409', async () => {
    const { repository, service } = setup();

    repository.close.mockResolvedValueOnce({ result: 'forbidden' });
    expect(await responseOf(service.close('u1', 3))).toMatchObject({
      code: 'poll_not_creator',
    });
    repository.close.mockResolvedValueOnce({ result: 'no_votes' });
    expect(await responseOf(service.close('u1', 3))).toMatchObject({
      code: 'poll_no_votes',
    });
    repository.close.mockResolvedValueOnce({ result: 'not_leading' });
    expect(await responseOf(service.close('u1', 3, 9))).toMatchObject({
      code: 'poll_option_not_leading',
    });
    repository.close.mockResolvedValueOnce({ result: 'invalid_option' });
    await expect(service.close('u1', 3, 9)).rejects.toThrow(
      ValidationFailedException,
    );
    repository.close.mockResolvedValueOnce({ result: 'closed' });
    expect(await responseOf(service.close('u1', 3))).toMatchObject({
      code: 'poll_closed',
    });
    repository.close.mockResolvedValueOnce({ result: 'done' });
    await expect(service.close('u1', 3)).resolves.toBe(poll);
  });
});
