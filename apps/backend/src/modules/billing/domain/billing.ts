export type SubscriptionState = {
  status: string;
  periodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  stripeSubscriptionId: string | null;
};

export type AccessVia = 'student' | 'subscription' | 'free' | 'trial';

export type BillingStatus = {
  /** False while Stripe is not configured: then nobody but a demo account is asked to pay. */
  enabled: boolean;
  hasAccess: boolean;
  via: AccessVia | null;
  subscription: Pick<
    SubscriptionState,
    'status' | 'periodEnd' | 'cancelAtPeriodEnd'
  > | null;
  /** End of the invite trial (#256) while it runs, else null. */
  trialEndsAt: Date | null;
  /** The subscription is simulated: no Stripe, no money. */
  demo: boolean;
};

export const DEMO_STATES = [
  'NONE',
  'ACTIVE',
  'CANCELLED',
  'PAYMENT_FAILED',
] as const;

export type DemoState = (typeof DEMO_STATES)[number];

/** Shown to demo accounts, which have no Stripe price to read. */
export const DEMO_PRICE = { amount: 990, currency: 'CZK' };

/**
 * What a demo account sees. Only the simulated state decides, not student status or a free month,
 * so any account can present the paywall.
 */
export const demoStatus = (state: DemoState, now: Date): BillingStatus => {
  const hasAccess = state === 'ACTIVE' || state === 'CANCELLED';
  const periodEnd = new Date(now);
  periodEnd.setUTCFullYear(periodEnd.getUTCFullYear() + 1);
  return {
    enabled: true,
    hasAccess,
    via: hasAccess ? 'subscription' : null,
    subscription:
      state === 'NONE'
        ? null
        : {
            status: state === 'PAYMENT_FAILED' ? 'past_due' : 'active',
            periodEnd,
            cancelAtPeriodEnd: state === 'CANCELLED',
          },
    trialEndsAt: null,
    demo: true,
  };
};

/** One calendar month on (#256); the 31 January gives the last day of February, not 3 March. */
export const trialEnd = (start: Date): Date => {
  const end = new Date(start);
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + 1);
  const lastDay = new Date(
    Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0),
  ).getUTCDate();
  end.setUTCDate(Math.min(start.getUTCDate(), lastDay));
  return end;
};

export const isTrialRunning = (trialEndsAt: Date | null, now: Date): boolean =>
  trialEndsAt !== null && trialEndsAt.getTime() > now.getTime();

export const isInviteValid = (
  invite: { expiresAt: Date },
  now: Date,
): boolean => invite.expiresAt.getTime() > now.getTime();

// Stripe refuses a Checkout trial that ends sooner than this; such a user is charged at once.
export const MIN_CHECKOUT_TRIAL_MS = 48 * 60 * 60 * 1000;

/** The Stripe `trial_end` (seconds) that keeps the rest of an invite trial when subscribing during it. */
export const checkoutTrialEnd = (
  trialEndsAt: Date | null,
  now: Date,
): number | undefined =>
  trialEndsAt && trialEndsAt.getTime() - now.getTime() >= MIN_CHECKOUT_TRIAL_MS
    ? Math.floor(trialEndsAt.getTime() / 1000)
    : undefined;

// A renewal moves periodEnd forward through a webhook; a late webhook must not lock a payer out.
// shortcut: a fixed day, enough for our redeploys; Stripe itself retries failed deliveries for 3 days
export const RENEWAL_GRACE_MS = 24 * 60 * 60 * 1000;

/**
 * Only a paid (`active`) or trialing subscription grants access; `past_due`, `unpaid`, `canceled`
 * and `incomplete` do not (#253: a failed payment cuts access at once). The period end is checked
 * when read, so a missed cancellation webhook cannot grant access for ever.
 */
export const subscriptionGrantsAccess = (
  subscription: SubscriptionState,
  now: Date,
): boolean =>
  (subscription.status === 'active' || subscription.status === 'trialing') &&
  subscription.periodEnd !== null &&
  subscription.periodEnd.getTime() + RENEWAL_GRACE_MS > now.getTime();

/** The subscription to show the user: the one granting access, else the newest that got past checkout. */
export const relevantSubscription = (
  subscriptions: SubscriptionState[],
  now: Date,
): SubscriptionState | null =>
  subscriptions.find((s) => subscriptionGrantsAccess(s, now)) ??
  subscriptions.find((s) => s.status !== 'incomplete') ??
  null;

/** Subscriptions that would still charge the card: what deleting the account must cancel in Stripe. */
export const isChargeable = (subscription: SubscriptionState): boolean =>
  subscription.stripeSubscriptionId !== null &&
  ['active', 'trialing', 'past_due', 'unpaid'].includes(subscription.status);
