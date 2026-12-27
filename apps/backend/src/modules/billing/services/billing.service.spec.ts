import { SubscriptionState } from '@/modules/billing/domain/billing';
import { BillingDemoRepository } from '@/modules/billing/repositories/billing-demo.repository';
import { BillingRepository } from '@/modules/billing/repositories/billing.repository';
import { StudentService } from '@/modules/student/services/student.service';
import { StripeClient } from '@/shared/auth/config/better-auth.config';
import { Config } from '@/shared/config/config.service';
import { mock } from 'jest-mock-extended';
import { BillingService } from './billing.service';

// BillingService → StudentService loads a .tsx e-mail template, which unit specs do not.
jest.mock('@/modules/student/services/student-code-email', () => ({}));

const now = new Date('2026-12-10T12:00:00Z');
const active: SubscriptionState = {
  status: 'active',
  periodEnd: new Date('2027-01-10T12:00:00Z'),
  cancelAtPeriodEnd: false,
  stripeSubscriptionId: 'sub_1',
};

describe('BillingService', () => {
  const repository = mock<BillingRepository>();
  const demoRepository = mock<BillingDemoRepository>();
  const studentService = mock<StudentService>();
  const cancel = jest.fn();
  const retrievePrice = jest.fn();
  const stripe = {
    subscriptions: { cancel },
    prices: { retrieve: retrievePrice },
  } as unknown as StripeClient;
  const config = (billingEnabled: boolean): Config =>
    ({ billingEnabled, stripePriceId: 'price_1' }) as unknown as Config;
  const service = (billingEnabled = true): BillingService =>
    new BillingService(
      config(billingEnabled),
      repository,
      demoRepository,
      studentService,
      billingEnabled ? stripe : null,
    );

  beforeEach(() => {
    jest.resetAllMocks();
    repository.findSubscriptions.mockResolvedValue([]);
    demoRepository.findState.mockResolvedValue(null);
    repository.findGrants.mockResolvedValue({
      freeAccess: false,
      trialEndsAt: null,
    });
    studentService.getStatus.mockResolvedValue({
      status: 'none',
      domain: null,
      verifiedUntil: null,
    });
  });

  describe('getStatus', () => {
    it('grants everyone access while billing is not configured', async () => {
      expect(await service(false).getStatus('u1', now)).toEqual({
        enabled: false,
        hasAccess: true,
        via: null,
        subscription: null,
        trialEndsAt: null,
        demo: false,
      });
      expect(repository.findSubscriptions).not.toHaveBeenCalled();
    });

    it('grants a paying user access through the subscription', async () => {
      repository.findSubscriptions.mockResolvedValue([active]);
      expect(await service().getStatus('u1', now)).toMatchObject({
        hasAccess: true,
        via: 'subscription',
        subscription: { status: 'active' },
      });
    });

    it('grants a flagged team account access without paying (#254)', async () => {
      repository.findGrants.mockResolvedValue({
        freeAccess: true,
        trialEndsAt: null,
      });
      expect(await service().getStatus('u1', now)).toEqual({
        enabled: true,
        hasAccess: true,
        via: 'free',
        subscription: null,
        trialEndsAt: null,
        demo: false,
      });
    });

    it('grants access during an invite trial and gives its end (#256)', async () => {
      const trialEndsAt = new Date('2026-12-20T12:00:00Z');
      repository.findGrants.mockResolvedValue({
        freeAccess: false,
        trialEndsAt,
      });
      expect(await service().getStatus('u1', now)).toEqual({
        enabled: true,
        hasAccess: true,
        via: 'trial',
        subscription: null,
        trialEndsAt,
        demo: false,
      });
    });

    it('refuses once the trial has ended, computed when read', async () => {
      repository.findGrants.mockResolvedValue({
        freeAccess: false,
        trialEndsAt: new Date('2026-12-10T11:59:59Z'),
      });
      expect(await service().getStatus('u1', now)).toMatchObject({
        hasAccess: false,
        via: null,
        trialEndsAt: null,
      });
    });

    it('shows a trial user who subscribed as a subscriber', async () => {
      repository.findGrants.mockResolvedValue({
        freeAccess: false,
        trialEndsAt: new Date('2026-12-20T12:00:00Z'),
      });
      repository.findSubscriptions.mockResolvedValue([
        { ...active, status: 'trialing' },
      ]);
      expect(await service().getStatus('u1', now)).toMatchObject({
        via: 'subscription',
      });
    });

    it('shows a flagged user who also pays their subscription, to manage it', async () => {
      repository.findGrants.mockResolvedValue({
        freeAccess: true,
        trialEndsAt: null,
      });
      repository.findSubscriptions.mockResolvedValue([active]);
      expect(await service().getStatus('u1', now)).toMatchObject({
        via: 'subscription',
      });
    });

    it('grants a flagged user with a failing subscription access, still showing the row', async () => {
      repository.findGrants.mockResolvedValue({
        freeAccess: true,
        trialEndsAt: null,
      });
      repository.findSubscriptions.mockResolvedValue([
        { ...active, status: 'past_due' },
      ]);
      expect(await service().getStatus('u1', now)).toEqual({
        enabled: true,
        hasAccess: true,
        via: 'free',
        subscription: {
          status: 'past_due',
          periodEnd: active.periodEnd,
          cancelAtPeriodEnd: false,
        },
        trialEndsAt: null,
        demo: false,
      });
    });

    it('grants a verified student access', async () => {
      studentService.getStatus.mockResolvedValue({
        status: 'verified',
        domain: 'cuni.cz',
        verifiedUntil: new Date('2027-06-01'),
      });
      expect(await service().getStatus('u1', now)).toMatchObject({
        hasAccess: true,
        via: 'student',
      });
    });

    it('refuses a past_due subscriber who is no student', async () => {
      repository.findSubscriptions.mockResolvedValue([
        { ...active, status: 'past_due' },
      ]);
      expect(await service().getStatus('u1', now)).toMatchObject({
        hasAccess: false,
        via: null,
        subscription: { status: 'past_due' },
      });
    });

    it('refuses an expired student', async () => {
      studentService.getStatus.mockResolvedValue({
        status: 'expired',
        domain: 'cuni.cz',
        verifiedUntil: new Date('2026-01-01'),
      });
      expect((await service().getStatus('u1', now)).hasAccess).toBe(false);
    });
  });

  describe('demo account', () => {
    it.each([
      ['NONE', false, null],
      ['ACTIVE', true, { status: 'active', cancelAtPeriodEnd: false }],
      ['CANCELLED', true, { status: 'active', cancelAtPeriodEnd: true }],
      [
        'PAYMENT_FAILED',
        false,
        { status: 'past_due', cancelAtPeriodEnd: false },
      ],
    ] as const)(
      'simulates %s without Stripe',
      async (state, hasAccess, shown) => {
        demoRepository.findState.mockResolvedValue(state);
        expect(await service(false).getStatus('u1', now)).toEqual({
          enabled: true,
          hasAccess,
          via: hasAccess ? 'subscription' : null,
          subscription: shown && {
            ...shown,
            periodEnd: new Date('2027-12-10T12:00:00Z'),
          },
          trialEndsAt: null,
          demo: true,
        });
      },
    );

    it('has a price to show without Stripe', async () => {
      demoRepository.findState.mockResolvedValue('NONE');
      expect(await service(false).getPrice('u1')).toEqual({
        amount: 990,
        currency: 'CZK',
      });
    });

    it('is ignored once Stripe is configured: a simulated payment opens nothing', async () => {
      demoRepository.findState.mockResolvedValue('ACTIVE');
      expect(await service().getStatus('u1', now)).toMatchObject({
        hasAccess: false,
        demo: false,
      });
    });
  });

  describe('getPrice', () => {
    const recurring = { interval: 'year' };

    it('gives the yearly price in major units', async () => {
      retrievePrice.mockResolvedValue({
        unit_amount: 99000,
        currency: 'czk',
        recurring,
      });
      expect(await service().getPrice('u1')).toEqual({
        amount: 990,
        currency: 'CZK',
      });
      expect(retrievePrice).toHaveBeenCalledWith('price_1');
    });

    it('does not divide a zero-decimal currency', async () => {
      retrievePrice.mockResolvedValue({
        unit_amount: 500,
        currency: 'jpy',
        recurring,
      });
      expect((await service().getPrice('u1')).amount).toBe(500);
    });

    it('refuses to show a price without a flat amount rather than 0', async () => {
      retrievePrice.mockResolvedValue({
        unit_amount: null,
        currency: 'czk',
        recurring,
      });
      await expect(service().getPrice('u1')).rejects.toMatchObject({
        response: { code: 'billing_misconfigured' },
      });
    });

    it('refuses a price that is not yearly rather than call it yearly', async () => {
      retrievePrice.mockResolvedValue({
        unit_amount: 9900,
        currency: 'czk',
        recurring: { interval: 'month' },
      });
      await expect(service().getPrice('u1')).rejects.toMatchObject({
        response: { code: 'billing_misconfigured' },
      });
    });

    it('is 404 billing_disabled while billing is not configured', async () => {
      await expect(service(false).getPrice('u1')).rejects.toMatchObject({
        status: 404,
        response: { code: 'billing_disabled' },
      });
    });
  });

  describe('cancelNow', () => {
    it('cancels every subscription that would still charge', async () => {
      repository.findSubscriptions.mockResolvedValue([
        active,
        { ...active, status: 'past_due', stripeSubscriptionId: 'sub_2' },
        { ...active, status: 'canceled', stripeSubscriptionId: 'sub_3' },
        { ...active, status: 'incomplete', stripeSubscriptionId: null },
      ]);
      await service().cancelNow('u1');
      expect(cancel.mock.calls).toEqual([['sub_1'], ['sub_2']]);
    });

    it('ignores a subscription Stripe no longer has', async () => {
      repository.findSubscriptions.mockResolvedValue([active]);
      cancel.mockRejectedValue({ code: 'resource_missing' });
      await expect(service().cancelNow('u1')).resolves.toBeUndefined();
    });

    it('fails on any other Stripe error', async () => {
      repository.findSubscriptions.mockResolvedValue([active]);
      cancel.mockRejectedValue(new Error('network'));
      await expect(service().cancelNow('u1')).rejects.toThrow('network');
    });

    it('does nothing while billing is not configured and nothing would charge', async () => {
      repository.findSubscriptions.mockResolvedValue([
        { ...active, status: 'canceled' },
      ]);
      await expect(service(false).cancelNow('u1')).resolves.toBeUndefined();
      expect(cancel).not.toHaveBeenCalled();
    });

    it('refuses when a subscription would still charge but Stripe is not configured', async () => {
      repository.findSubscriptions.mockResolvedValue([active]);
      await expect(service(false).cancelNow('u1')).rejects.toMatchObject({
        status: 503,
        response: { code: 'billing_unavailable' },
      });
    });
  });
});
