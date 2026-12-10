import { KvintetRepository } from '@/modules/kvintet/repositories/kvintet.repository';
import type { BetterAuth } from '@/shared/auth/providers/better-auth.provider';
import { getSessionFromRequest } from '@/shared/auth/utils/get-session-from-request';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { mock, type MockProxy } from 'jest-mock-extended';
import { MemberGuard } from './member.guard';

jest.mock('@/shared/auth/providers/better-auth.provider', () => ({
  InjectBetterAuth: (): undefined => undefined,
}));
jest.mock('@/shared/auth/utils/get-session-from-request', () => ({
  getSessionFromRequest: jest.fn(),
}));

const setup = (
  session: unknown,
  isMember: boolean,
): {
  guard: MemberGuard;
  context: ExecutionContext;
  request: { session?: unknown };
  repository: MockProxy<KvintetRepository>;
} => {
  jest.mocked(getSessionFromRequest).mockResolvedValue(session);
  const repository = mock<KvintetRepository>();
  repository.isMember.mockResolvedValue(isMember);
  const request: { session?: unknown } = {};
  const context = {
    switchToHttp: () => ({ getRequest: (): unknown => request }),
  } as unknown as ExecutionContext;
  return {
    guard: new MemberGuard({} as BetterAuth, repository),
    context,
    request,
    repository,
  };
};

describe('MemberGuard', () => {
  it('rejects a request without a session with 401 Unauthorized', async (): Promise<void> => {
    const { guard, context } = setup(null, false);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a signed-in user who is not in any kvintet with 403 Forbidden', async (): Promise<void> => {
    const session = { user: { id: 'u1' } };
    const { guard, context } = setup(session, false);

    await expect(guard.canActivate(context)).rejects.toMatchObject({
      response: expect.objectContaining({ code: 'forbidden' }),
    });
  });

  it('rejects an admin who is not in any kvintet with 403 Forbidden, so an admin cannot read messages', async (): Promise<void> => {
    const session = { user: { id: 'u1', role: 'admin' } };
    const { guard, context } = setup(session, false);

    await expect(guard.canActivate(context)).rejects.toMatchObject({
      response: expect.objectContaining({ code: 'forbidden' }),
    });
  });

  it('allows a member through and stores the session on the request', async (): Promise<void> => {
    const session = { user: { id: 'u1' } };
    const { guard, context, request, repository } = setup(session, true);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(repository.isMember).toHaveBeenCalledWith('u1');
    expect(request).toEqual({ session });
  });
});
