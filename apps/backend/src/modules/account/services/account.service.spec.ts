import { AccountRepository } from '@/modules/account/repositories/account.repository';
import { AccountService } from '@/modules/account/services/account.service';
import { BillingService } from '@/modules/billing/services/billing.service';
import { mock } from 'jest-mock-extended';

// BillingService → StudentService loads a .tsx e-mail template, which unit specs do not.
jest.mock('@/modules/student/services/student-code-email', () => ({}));

describe('AccountService', () => {
  const accountRepository = mock<AccountRepository>();
  const billingService = mock<BillingService>();
  const service = new AccountService(accountRepository, billingService);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('cancels the Stripe subscription, then deletes the account', async () => {
    const calls: string[] = [];
    billingService.cancelNow.mockImplementation(async () => {
      calls.push('cancel');
    });
    accountRepository.deleteAccount.mockImplementation(async () => {
      calls.push('delete');
    });

    await service.deleteAccount('user-1');

    expect(billingService.cancelNow).toHaveBeenCalledWith('user-1');
    expect(accountRepository.deleteAccount).toHaveBeenCalledWith('user-1');
    expect(calls).toEqual(['cancel', 'delete']);
  });

  it('keeps the account when Stripe cannot cancel the subscription', async () => {
    billingService.cancelNow.mockRejectedValue(new Error('stripe down'));

    await expect(service.deleteAccount('user-1')).rejects.toThrow(
      'stripe down',
    );
    expect(accountRepository.deleteAccount).not.toHaveBeenCalled();
  });
});
