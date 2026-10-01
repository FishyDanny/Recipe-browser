import Stripe from 'stripe';
import { NextResponse } from 'next/server';

/**
 * Payments are switched off: RecipeBrowser is a free early access build with
 * no billing set up, and no UI offers checkout. Both a secret key and PAYMENTS_ENABLED=true are required,
 * so a stray key in the environment cannot start taking money.
 */
export function paymentsEnabled(): boolean {
  return (
    process.env.PAYMENTS_ENABLED === 'true' &&
    Boolean(process.env.STRIPE_SECRET_KEY)
  );
}

let cachedClient: Stripe | null = null;

/**
 * Creates the Stripe client on first use instead of at import time, so
 * `next build` and CI work without a Stripe key. Returns null while
 * payments are off.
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
  "Payments aren't switched on. RecipeBrowser is a free early access build with no billing set up.";

export function paymentsOffResponse() {
  return NextResponse.json({ error: PAYMENTS_OFF_MESSAGE }, { status: 503 });
}

export const STRIPE_PLANS = {
  family: {
    name: 'RecipeBrowser Family',
    monthlyPriceId: process.env.STRIPE_FAMILY_MONTHLY_PRICE_ID ?? '',
    yearlyPriceId: process.env.STRIPE_FAMILY_YEARLY_PRICE_ID ?? '',
  },
} as const;

export type PlanKey = keyof typeof STRIPE_PLANS;

export function isPaidSubscription(status: string | null | undefined): boolean {
  return status === 'active';
}
