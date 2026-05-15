import Stripe from 'stripe';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export const STRIPE_PLANS = {
  pro: {
    name: 'Recipe Browser Pro',
    monthlyPriceId: process.env.STRIPE_PRO_MONTHLY_PRICE_ID!,
    yearlyPriceId: process.env.STRIPE_PRO_YEARLY_PRICE_ID!,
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