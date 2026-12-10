import { AccountRepository } from '@/modules/account/repositories/account.repository';
import { BillingService } from '@/modules/billing/services/billing.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AccountService {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly billingService: BillingService,
  ) {}

  async deleteAccount(userId: string): Promise<void> {
    // First, and fatal on failure: otherwise Stripe keeps charging a card for a deleted account.
    await this.billingService.cancelNow(userId);
    await this.accountRepository.deleteAccount(userId);
  }
}
