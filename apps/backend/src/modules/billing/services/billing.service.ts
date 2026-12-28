import {
  BillingStatus,
  DEMO_PRICE,
  demoStatus,
  isChargeable,
  isTrialRunning,
  relevantSubscription,
  subscriptionGrantsAccess,
} from '@/modules/billing/domain/billing';
import { BillingDemoRepository } from '@/modules/billing/repositories/billing-demo.repository';
import { BillingRepository } from '@/modules/billing/repositories/billing.repository';
import { StudentService } from '@/modules/student/services/student.service';
import { StripeClient } from '@/shared/auth/config/better-auth.config';
import { Config } from '@/shared/config/config.service';
import {
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

/** Null while Stripe is not configured. */
export const STRIPE_CLIENT = 'StripeClient';

export type Price = { amount: number; currency: string };

// Stripe amounts are in the smallest unit; these currencies have none below the main one.
// https://docs.stripe.com/currencies#zero-decimal
const ZERO_DECIMAL_CURRENCIES = [
  'BIF',
  'CLP',
  'DJF',
  'GNF',
  'JPY',
  'KMF',
  'KRW',
  'MGA',
  'PYG',
  'RWF',
  'UGX',
  'VND',
  'VUV',
  'XAF',
  'XOF',
  'XPF',
];

@Injectable()
export class BillingService {
  constructor(
    private readonly config: Config,
    private readonly billingRepository: BillingRepository,
    private readonly demoRepository: BillingDemoRepository,
    private readonly studentService: StudentService,
    @Inject(STRIPE_CLIENT) private readonly stripe: StripeClient | null,
  ) {}

  /** What the paywall asks: decided here on every request, never by the client (#253). */
  async getStatus(userId: string, now = new Date()): Promise<BillingStatus> {
    if (!this.config.billingEnabled) {
      const demo = await this.demoRepository.findState(userId);
      if (demo) return demoStatus(demo, now);
      return {
        enabled: false,
        hasAccess: true,
        via: null,
        subscription: null,
        trialEndsAt: null,
        demo: false,
      };
    }
    const grants = await this.billingRepository.findGrants(userId);
    const trialEndsAt = isTrialRunning(grants.trialEndsAt, now)
      ? grants.trialEndsAt
      : null;
    const subscription = relevantSubscription(
      await this.billingRepository.findSubscriptions(userId),
      now,
    );
    const shown = subscription && {
      status: subscription.status,
      periodEnd: subscription.periodEnd,
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
    };
    if (subscription && subscriptionGrantsAccess(subscription, now)) {
      return {
        enabled: true,
        hasAccess: true,
        via: 'subscription',
        subscription: shown,
        trialEndsAt,
        demo: false,
      };
    }
    if (grants.freeAccess) {
      return {
        enabled: true,
        hasAccess: true,
        via: 'free',
        subscription: shown,
        trialEndsAt,
        demo: false,
      };
    }
    if (trialEndsAt) {
      return {
        enabled: true,
        hasAccess: true,
        via: 'trial',
        subscription: shown,
        trialEndsAt,
        demo: false,
      };
    }
    const student = await this.studentService.getStatus(userId, now);
    return {
      enabled: true,
      hasAccess: student.status === 'verified',
      via: student.status === 'verified' ? 'student' : null,
      subscription: shown,
      trialEndsAt: null,
      demo: false,
    };
  }

  async hasAccess(userId: string): Promise<boolean> {
    return (await this.getStatus(userId)).hasAccess;
  }

  async getPrice(userId: string): Promise<Price> {
    if (
      !this.config.billingEnabled &&
      (await this.demoRepository.findState(userId))
    ) {
      return DEMO_PRICE;
    }
    if (!this.stripe || !this.config.stripePriceId) {
      throw new NotFoundException({
        code: 'billing_disabled',
        message: 'Billing is not configured',
      });
    }
    const price = await this.stripe.prices.retrieve(this.config.stripePriceId);
    // A price without a flat amount must not show as free, nor a monthly one as yearly.
    if (price.unit_amount === null || price.recurring?.interval !== 'year') {
      throw new InternalServerErrorException({
        code: 'billing_misconfigured',
        message: 'The Stripe price is not a flat yearly price',
      });
    }
    const currency = price.currency.toUpperCase();
    return {
      amount: ZERO_DECIMAL_CURRENCIES.includes(currency)
        ? price.unit_amount
        : price.unit_amount / 100,
      currency,
    };
  }

  /**
   * Cancels at once, without a refund, everything that would still charge the user's card.
   * Account deletion calls it first: a failure here must stop the deletion.
   */
  async cancelNow(userId: string): Promise<void> {
    const chargeable = (
      await this.billingRepository.findSubscriptions(userId)
    ).filter(isChargeable);
    if (chargeable.length === 0) return;
    // Keys removed or mistyped after people subscribed: Stripe would go on charging them.
    if (!this.stripe) {
      throw new ServiceUnavailableException({
        code: 'billing_unavailable',
        message: 'A subscription is running but Stripe is not configured',
      });
    }
    for (const subscription of chargeable) {
      try {
        await this.stripe.subscriptions.cancel(
          subscription.stripeSubscriptionId!,
        );
      } catch (error) {
        // Already gone in Stripe (e.g. cancelled in the dashboard): nothing left to charge.
        if ((error as { code?: string }).code !== 'resource_missing')
          throw error;
      }
    }
  }
}
