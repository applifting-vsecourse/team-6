import {
  checkoutTrialEnd,
  isChargeable,
  isTrialRunning,
  relevantSubscription,
  RENEWAL_GRACE_MS,
  subscriptionGrantsAccess,
  SubscriptionState,
  trialEnd,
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

describe('trialEnd (#256)', () => {
  it.each([
    ['2026-12-10T12:00:00Z', '2027-01-10T12:00:00Z'],
    ['2027-01-31T08:00:00Z', '2027-02-28T08:00:00Z'],
    ['2028-01-31T08:00:00Z', '2028-02-29T08:00:00Z'],
    ['2027-03-31T08:00:00Z', '2027-04-30T08:00:00Z'],
  ])('is one calendar month after %s', (start, end) => {
    expect(trialEnd(new Date(start)).toISOString()).toBe(
      new Date(end).toISOString(),
    );
  });
});

describe('isTrialRunning', () => {
  it('runs until its end, not at it', () => {
    expect(isTrialRunning(later, now)).toBe(true);
    expect(isTrialRunning(now, now)).toBe(false);
    expect(isTrialRunning(null, now)).toBe(false);
  });
});

describe('checkoutTrialEnd', () => {
  it('keeps the rest of the trial in seconds', () => {
    expect(checkoutTrialEnd(later, now)).toBe(later.getTime() / 1000);
  });

  it('charges at once when less than the 48 h Stripe accepts are left, or no trial', () => {
    const soon = new Date(now.getTime() + 47 * 60 * 60 * 1000);
    expect(checkoutTrialEnd(soon, now)).toBeUndefined();
    expect(checkoutTrialEnd(null, now)).toBeUndefined();
  });
});
