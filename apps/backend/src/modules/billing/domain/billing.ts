export type SubscriptionState = {
  status: string;
  periodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  stripeSubscriptionId: string | null;
};

export type AccessVia = 'student' | 'subscription' | 'free';

export type BillingStatus = {
  /** False while Stripe is not configured: then nobody is asked to pay. */
  enabled: boolean;
  hasAccess: boolean;
  via: AccessVia | null;
  subscription: Pick<
    SubscriptionState,
    'status' | 'periodEnd' | 'cancelAtPeriodEnd'
  > | null;
};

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
