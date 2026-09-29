import type Stripe from 'stripe';
import { mapStripeStatus, stripeIdOf, subscriptionChangeFor } from '../subscription';

const ALL_STATUSES: Stripe.Subscription.Status[] = [
  'active',
  'canceled',
  'incomplete',
  'incomplete_expired',
  'past_due',
  'paused',
  'trialing',
  'unpaid',
];

function event(type: string, object: Record<string, unknown>, created = 1_790_000_000): Stripe.Event {
  return { id: `evt_${type}`, type, created, data: { object } } as unknown as Stripe.Event;
}

describe('mapStripeStatus', () => {
  it('maps every Stripe status to one of ours', () => {
    const mapped = Object.fromEntries(ALL_STATUSES.map((status) => [status, mapStripeStatus(status)]));
    expect(mapped).toEqual({
      active: 'active',
      trialing: 'active',
      past_due: 'past_due',
      unpaid: 'past_due',
      paused: 'past_due',
      canceled: 'canceled',
      incomplete: 'free',
      incomplete_expired: 'free',
    });
  });

  it('throws for a status it has never heard of rather than storing it', () => {
    expect(() => mapStripeStatus('mystery' as Stripe.Subscription.Status)).toThrow(/Unhandled Stripe subscription status/);
  });
});

describe('subscriptionChangeFor', () => {
  it('activates on a paid subscription checkout, for the user in the metadata', () => {
    const change = subscriptionChangeFor(
      event('checkout.session.completed', {
        mode: 'subscription',
        customer: 'cus_1',
        payment_status: 'paid',
        metadata: { userId: 'sam', planKey: 'family' },
      })
    );
    expect(change).toEqual({
      customerId: 'cus_1',
      userId: 'sam',
      data: { stripeCustomerId: 'cus_1', subscriptionStatus: 'active', subscriptionTier: 'family' },
      occurredAt: new Date(1_790_000_000 * 1000),
    });
  });

  it('does not activate a checkout whose payment has not gone through yet', () => {
    const change = subscriptionChangeFor(
      event('checkout.session.completed', { mode: 'subscription', customer: 'cus_1', payment_status: 'unpaid', metadata: { userId: 'sam' } })
    );
    expect(change?.data).toEqual({ stripeCustomerId: 'cus_1' });
  });

  it('ignores one-off payment checkouts', () => {
    expect(subscriptionChangeFor(event('checkout.session.completed', { mode: 'payment', customer: 'cus_1' }))).toBeNull();
  });

  it('maps subscription updates, with the period end', () => {
    const change = subscriptionChangeFor(
      event('customer.subscription.updated', {
        status: 'unpaid',
        customer: { id: 'cus_2' },
        items: { data: [{ current_period_end: 1_792_000_000 }] },
      })
    );
    expect(change).toMatchObject({
      customerId: 'cus_2',
      data: { subscriptionStatus: 'past_due', subscriptionTier: null, currentPeriodEnd: new Date(1_792_000_000 * 1000) },
    });
  });

  it('cancels on deletion and marks failed payments past due', () => {
    expect(subscriptionChangeFor(event('customer.subscription.deleted', { customer: 'cus_3' }))?.data).toEqual({
      subscriptionStatus: 'canceled',
      subscriptionTier: null,
      currentPeriodEnd: null,
    });
    expect(subscriptionChangeFor(event('invoice.payment_failed', { customer: 'cus_3' }))?.data).toEqual({
      subscriptionStatus: 'past_due',
    });
  });

  it('returns null for events that do not change a subscription', () => {
    expect(subscriptionChangeFor(event('customer.created', { id: 'cus_4' }))).toBeNull();
  });
});

describe('helpers', () => {
  it('reads ids from strings or expanded objects', () => {
    expect(stripeIdOf('cus_1')).toBe('cus_1');
    expect(stripeIdOf({ id: 'cus_2' })).toBe('cus_2');
    expect(stripeIdOf(null)).toBeNull();
  });
});
