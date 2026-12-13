import { ProfileRepository } from '@/modules/profile/repositories/profile.repository';
import type { BetterAuth } from '@/shared/auth/providers/better-auth.provider';
import { getSessionFromRequest } from '@/shared/auth/utils/get-session-from-request';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { mock, type MockProxy } from 'jest-mock-extended';
import { OnboardedGuard } from './onboarded.guard';

jest.mock('@/shared/auth/providers/better-auth.provider', () => ({
  InjectBetterAuth: (): undefined => undefined,
}));
jest.mock('@/shared/auth/utils/get-session-from-request', () => ({
  getSessionFromRequest: jest.fn(),
}));

const setup = (
  session: unknown,
  isOnboarded: boolean,
): {
  guard: OnboardedGuard;
  context: ExecutionContext;
  request: { session?: unknown };
  repository: MockProxy<ProfileRepository>;
} => {
  jest.mocked(getSessionFromRequest).mockResolvedValue(session);
  const repository = mock<ProfileRepository>();
  repository.isOnboarded.mockResolvedValue(isOnboarded);
  const request: { session?: unknown } = {};
  const context = {
    switchToHttp: () => ({ getRequest: (): unknown => request }),
  } as unknown as ExecutionContext;
  return {
    guard: new OnboardedGuard({} as BetterAuth, repository),
    context,
    request,
    repository,
  };
};

describe('OnboardedGuard', () => {
  it('rejects a request without a session with 401 Unauthorized', async (): Promise<void> => {
    const { guard, context } = setup(null, false);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a user who has not finished onboarding with 403 and ONBOARDING_REQUIRED', async (): Promise<void> => {
    const { guard, context } = setup({ user: { id: 'u1' } }, false);

    await expect(guard.canActivate(context)).rejects.toMatchObject({
      status: 403,
      response: { code: 'ONBOARDING_REQUIRED' },
    });
  });

  it('allows an onboarded user through and stores session on request', async (): Promise<void> => {
    const session = { user: { id: 'u1' } };
    const { guard, context, request, repository } = setup(session, true);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(repository.isOnboarded).toHaveBeenCalledWith('u1');
    expect(request.session).toBe(session);
  });
});
