import { DemoState } from '@/modules/billing/domain/billing';
import {
  BillingDemoRepository,
  DemoAccount,
} from '@/modules/billing/repositories/billing-demo.repository';
import { Config } from '@/shared/config/config.service';
import { Injectable, NotFoundException } from '@nestjs/common';

/** Simulated subscriptions for presentations, only for accounts an admin picked. */
@Injectable()
export class BillingDemoService {
  constructor(
    private readonly config: Config,
    private readonly repository: BillingDemoRepository,
  ) {}

  async setState(userId: string, state: DemoState): Promise<void> {
    if (
      this.config.billingEnabled ||
      !(await this.repository.setState(userId, state))
    ) {
      throw new NotFoundException({
        code: 'billing_demo_off',
        message: 'The payment demo is not on for this account',
      });
    }
  }

  list(): Promise<DemoAccount[]> {
    return this.repository.list();
  }

  async enable(email: string): Promise<void> {
    // BetterAuth stores e-mails in lower case.
    if (!(await this.repository.enable(email.toLowerCase()))) {
      throw new NotFoundException({
        code: 'billing_demo_account_not_found',
        message: 'No account with this e-mail',
      });
    }
  }

  disable(userId: string): Promise<void> {
    return this.repository.disable(userId);
  }
}
