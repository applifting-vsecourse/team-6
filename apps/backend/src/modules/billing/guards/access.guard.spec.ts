import { BillingService } from '@/modules/billing/services/billing.service';
import { ExecutionContext, HttpException } from '@nestjs/common';
import { mock } from 'jest-mock-extended';
import { AccessGuard } from './access.guard';

// BillingService → StudentService loads a .tsx e-mail template, which unit specs do not.
jest.mock('@/modules/student/services/student-code-email', () => ({}));

const contextFor = (userId: string): ExecutionContext =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({ session: { user: { id: userId } } }),
    }),
  }) as unknown as ExecutionContext;

describe('AccessGuard', () => {
  const billingService = mock<BillingService>();
  const guard = new AccessGuard(billingService);

  it('lets a caller with access through', async () => {
    billingService.hasAccess.mockResolvedValue(true);
    await expect(guard.canActivate(contextFor('u1'))).resolves.toBe(true);
    expect(billingService.hasAccess).toHaveBeenCalledWith('u1');
  });

  it('answers 402 subscription_required otherwise', async () => {
    billingService.hasAccess.mockResolvedValue(false);
    const error = await guard
      .canActivate(contextFor('u1'))
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(402);
    expect((error as HttpException).getResponse()).toMatchObject({
      code: 'subscription_required',
    });
  });
});
