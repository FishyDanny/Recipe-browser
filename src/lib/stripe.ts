import Stripe from 'stripe';
import { NextResponse } from 'next/server';

/**
 * Payments work only when STRIPE_SECRET_KEY is set. Without it the Stripe
 * routes answer 503 instead of crashing, and `next build` and CI do not
 * need a key.
 *
 * Same shape as the redesign-port branch (getStripe, paymentsOffResponse),
 * which also requires PAYMENTS_ENABLED=true; main keeps the key as the only
 * switch.
 */
export function paymentsEnabled(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

let cachedClient: Stripe | null = null;

/**
 * Creates the Stripe client on first use instead of at import time.
 * Returns null while payments are off.
 */
export function getStripe(): Stripe | null {
  if (!paymentsEnabled()) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = new Stripe(process.env.STRIPE_SECRET_KEY as string);
  }
  return cachedClient;
}

export const PAYMENTS_OFF_MESSAGE =
  "Payments aren't set up on this server yet, so subscriptions are unavailable. Please try again later.";

export function paymentsOffResponse() {
  return NextResponse.json({ error: PAYMENTS_OFF_MESSAGE }, { status: 503 });
}

export const STRIPE_PLANS = {
  pro: {
    name: 'Recipe Browser Pro',
    monthlyPriceId: process.env.STRIPE_PRO_MONTHLY_PRICE_ID ?? '',
    yearlyPriceId: process.env.STRIPE_PRO_YEARLY_PRICE_ID ?? '',
    monthlyPrice: 6.99,
    yearlyPrice: 59.99,
  },
} as const;

export type PlanKey = keyof typeof STRIPE_PLANS;

export function getPlanDetails(key: PlanKey) {
  return STRIPE_PLANS[key];
}

export function isProSubscription(status: string | null | undefined): boolean {
  return status === 'active';
}
