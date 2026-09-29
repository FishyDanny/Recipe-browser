import type Stripe from 'stripe';
import type { SubscriptionStatus } from '@prisma/client';

/**
 * Subscription state for the Family plan, driven by Stripe webhook events.
 * Pure functions only: the webhook route handles signatures, storage,
 * idempotency and ordering.
 *
 * Only `active` gives Family features (see planForSubscription in plans.ts).
 */

/**
 * Maps every Stripe subscription status to one of ours. The switch has no
 * default, so a status Stripe adds later fails the type check here instead
 * of being written to the database unchecked.
 */
export function mapStripeStatus(status: Stripe.Subscription.Status): SubscriptionStatus {
  switch (status) {
    case 'active':
    case 'trialing':
      return 'active';
    case 'past_due':
    // Retries have run out (unpaid) or the trial ended without a payment
    // method (paused): the cook needs to act, so no Family access.
    case 'unpaid':
    case 'paused':
      return 'past_due';
    case 'canceled':
      return 'canceled';
    // The first payment never went through, so nothing was ever paid for.
    case 'incomplete':
    case 'incomplete_expired':
      return 'free';
    default: {
      const unhandled: never = status;
      throw new Error(`Unhandled Stripe subscription status: ${String(unhandled)}`);
    }
  }
}

/** A Stripe id from a field that may be an id, an expanded object or null. */
export function stripeIdOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === 'string' ? value : value.id;
}

export interface SubscriptionChange {
  /** Who the change is for: a Stripe customer, or (for checkout) our own user id. */
  customerId: string | null;
  userId: string | null;
  data: {
    subscriptionStatus?: SubscriptionStatus;
    subscriptionTier?: string | null;
    currentPeriodEnd?: Date | null;
    stripeCustomerId?: string;
  };
  /** When Stripe says the event happened. */
  occurredAt: Date;
}

function periodEndOf(subscription: Stripe.Subscription): Date | null {
  const end = subscription.items?.data?.[0]?.current_period_end;
  return typeof end === 'number' ? new Date(end * 1000) : null;
}

/**
 * What a webhook event means for a cook's subscription, or null for events
 * that change nothing. Never throws for an event type it does not know.
 */
export function subscriptionChangeFor(event: Stripe.Event): SubscriptionChange | null {
  const occurredAt = new Date(event.created * 1000);

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      if (session.mode !== 'subscription') return null;
      const customerId = stripeIdOf(session.customer);
      const paid = session.payment_status === 'paid' || session.payment_status === 'no_payment_required';
      return {
        customerId,
        userId: session.metadata?.userId ?? null,
        data: {
          ...(customerId ? { stripeCustomerId: customerId } : {}),
          // A delayed payment method finishes later; the subscription events
          // that follow set the state then.
          ...(paid ? { subscriptionStatus: 'active' as const, subscriptionTier: session.metadata?.planKey || 'family' } : {}),
        },
        occurredAt,
      };
    }

    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      const subscription = event.data.object;
      const status = mapStripeStatus(subscription.status);
      return {
        customerId: stripeIdOf(subscription.customer),
        userId: null,
        data: {
          subscriptionStatus: status,
          subscriptionTier: status === 'active' ? 'family' : null,
          currentPeriodEnd: periodEndOf(subscription),
        },
        occurredAt,
      };
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object;
      return {
        customerId: stripeIdOf(subscription.customer),
        userId: null,
        data: { subscriptionStatus: 'canceled', subscriptionTier: null, currentPeriodEnd: null },
        occurredAt,
      };
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object;
      return {
        customerId: stripeIdOf(invoice.customer),
        userId: null,
        data: { subscriptionStatus: 'past_due' },
        occurredAt,
      };
    }

    default:
      return null;
  }
}
