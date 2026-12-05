import { PollIdPipe } from '@/modules/chat/controllers/poll-id.pipe';
import { PollController } from '@/modules/chat/controllers/poll.controller';
import { Poll } from '@/modules/chat/domain/poll';
import { PollService } from '@/modules/chat/services/poll.service';
import { ArgumentMetadata, NotFoundException } from '@nestjs/common';
import { mock } from 'jest-mock-extended';

// See message.controller.spec.ts: the real provider pulls in ESM-only packages.
jest.mock('@/shared/auth/providers/better-auth.provider', () => ({
  InjectBetterAuth: (): undefined => undefined,
}));
jest.mock('@/shared/auth/utils/get-session-from-request', () => ({
  getSessionFromRequest: jest.fn(),
}));

const caller = { id: 'u1', email: 'a@b.c', name: 'A', role: 'user' } as const;
const poll: Poll = {
  id: 3,
  status: 'OPEN',
  createdBy: 'u1',
  creatorIsMember: true,
  createdAt: new Date(),
  chosenStartsAt: null,
  options: [
    {
      id: 10,
      startsAt: new Date('2026-12-05T18:00:00.000Z'),
      voterIds: ['u1'],
    },
    { id: 11, startsAt: new Date('2026-12-06T18:00:00.000Z'), voterIds: [] },
  ],
  memberCount: 5,
  votedCount: 1,
};

describe('PollController', () => {
  it('delegates with the caller and the poll id, and shows my ticks and canClose', async () => {
    const service = mock<PollService>();
    service.get.mockResolvedValue(poll);
    service.vote.mockResolvedValue(poll);
    service.close.mockResolvedValue(poll);
    const controller = new PollController(service);

    const dto = await controller.get(caller, 3);
    await controller.vote(caller, 3, { optionIds: [10] });
    await controller.close(caller, 3, { optionId: 10 });

    expect(service.get).toHaveBeenCalledWith('u1', 3);
    expect(service.vote).toHaveBeenCalledWith('u1', 3, [10]);
    expect(service.close).toHaveBeenCalledWith('u1', 3, 10);
    expect(dto.canClose).toBe(true);
    expect(dto.options.map((option) => option.mine)).toEqual([true, false]);
    expect(dto.options[0].startsAt).toBe('2026-12-05T18:00:00.000Z');
  });

  it('says when anyone may close, and lets another member only from then on', async () => {
    const service = mock<PollService>();
    const controller = new PollController(service);
    const createdAt = new Date(Date.now() - 86_400_000);
    service.get.mockResolvedValue({ ...poll, createdBy: 'u2', createdAt });

    const young = await controller.get(caller, 3);
    service.get.mockResolvedValue({
      ...poll,
      createdBy: 'u2',
      createdAt: new Date(Date.now() - 4 * 86_400_000),
    });
    const old = await controller.get(caller, 3);

    expect(young.canClose).toBe(false);
    expect(young.anyoneCanCloseAt).toBe(
      new Date(createdAt.getTime() + 3 * 86_400_000).toISOString(),
    );
    expect(old.canClose).toBe(true);
  });

  it('turns an id outside the integer range into poll_not_found', async () => {
    const pipe = new PollIdPipe();
    const metadata: ArgumentMetadata = { type: 'param', data: 'id' };

    await expect(pipe.transform('3', metadata)).resolves.toBe(3);
    await expect(pipe.transform('2147483648', metadata)).rejects.toThrow(
      NotFoundException,
    );
    await expect(pipe.transform('0', metadata)).rejects.toThrow(
      NotFoundException,
    );
    await expect(pipe.transform('abc', metadata)).rejects.toThrow();
  });
});
