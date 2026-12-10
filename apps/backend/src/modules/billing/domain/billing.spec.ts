import {
  isChargeable,
  relevantSubscription,
  RENEWAL_GRACE_MS,
  subscriptionGrantsAccess,
  SubscriptionState,
} from './billing';

const now = new Date('2026-12-10T12:00:00Z');
const later = new Date('2027-01-10T12:00:00Z');
const sub = (over: Partial<SubscriptionState> = {}): SubscriptionState => ({
  status: 'active',
  periodEnd: later,
  cancelAtPeriodEnd: false,
  stripeSubscriptionId: 'sub_1',
  ...over,
});

describe('subscriptionGrantsAccess', () => {
  it.each(['active', 'trialing'])('grants %s within the period', (status) => {
    expect(subscriptionGrantsAccess(sub({ status }), now)).toBe(true);
  });

  it.each(['past_due', 'unpaid', 'canceled', 'incomplete', 'paused'])(
    'refuses %s',
    (status) => {
      expect(subscriptionGrantsAccess(sub({ status }), now)).toBe(false);
    },
  );

  it('keeps access for a cancelled-at-period-end subscription until the period ends', () => {
    expect(
      subscriptionGrantsAccess(sub({ cancelAtPeriodEnd: true }), now),
    ).toBe(true);
  });

  it('tolerates a late renewal webhook for a day, not longer', () => {
    const ended = new Date(now.getTime() - 1000);
    expect(subscriptionGrantsAccess(sub({ periodEnd: ended }), now)).toBe(true);
    const longAgo = new Date(now.getTime() - RENEWAL_GRACE_MS - 1);
    expect(subscriptionGrantsAccess(sub({ periodEnd: longAgo }), now)).toBe(
      false,
    );
  });

  it('refuses a subscription without a period end', () => {
    expect(subscriptionGrantsAccess(sub({ periodEnd: null }), now)).toBe(false);
  });
});

describe('relevantSubscription', () => {
  it('prefers the one granting access over a newer one', () => {
    const active = sub();
    expect(
      relevantSubscription([sub({ status: 'incomplete' }), active], now),
    ).toBe(active);
  });

  it('skips abandoned checkouts and shows the newest real one', () => {
    const pastDue = sub({ status: 'past_due' });
    expect(
      relevantSubscription(
        [sub({ status: 'incomplete' }), pastDue, sub({ status: 'canceled' })],
        now,
      ),
    ).toBe(pastDue);
  });

  it('is null without subscriptions', () => {
    expect(relevantSubscription([], now)).toBeNull();
  });
});

describe('isChargeable', () => {
  it.each(['active', 'trialing', 'past_due', 'unpaid'])('%s is', (status) => {
    expect(isChargeable(sub({ status }))).toBe(true);
  });

  it.each(['canceled', 'incomplete', 'incomplete_expired'])(
    '%s is not',
    (status) => {
      expect(isChargeable(sub({ status }))).toBe(false);
    },
  );

  it('needs a Stripe subscription id', () => {
    expect(isChargeable(sub({ stripeSubscriptionId: null }))).toBe(false);
  });
});
