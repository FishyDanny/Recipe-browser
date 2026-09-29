/**
 * Plans and their limits, in one place.
 *
 * RecipeBrowser is in a free beta. Everything social (saving, creating,
 * remixing, sharing, cook mode, scaling and the Aussie conversion) is free and
 * has no caps. The Family plan is planned pricing only: payments are off and
 * the Family features below are not built yet, so these limits are shown in
 * the UI but not enforced (LIMITS_ENFORCED is false).
 */

export type PlanId = 'free' | 'family';

export type FamilyFeature = 'privateCookbook' | 'mealPlan' | 'mergedShoppingList' | 'pdfExport';

export interface PlanLimits {
  /** People who can share one private family cookbook, the owner included. 0 means no private cookbook. */
  familyMembers: number;
  /** Recipes and remixes that can be kept private to the family. */
  privateRecipes: number;
  features: Record<FamilyFeature, boolean>;
}

export interface PlanPrice {
  /** Australian dollars, GST included. */
  monthlyAud: number;
  yearlyAud: number;
}

export interface PlanDefinition {
  id: PlanId;
  name: string;
  summary: string;
  price: PlanPrice | null;
  limits: PlanLimits;
}

/** Limits are displayed during the free beta, not enforced. */
export const LIMITS_ENFORCED = false;

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Free',
    summary: 'Everything social, with no caps.',
    price: null,
    limits: {
      familyMembers: 0,
      privateRecipes: 0,
      features: { privateCookbook: false, mealPlan: false, mergedShoppingList: false, pdfExport: false },
    },
  },
  family: {
    id: 'family',
    name: 'Family',
    summary: 'A private family cookbook for up to 6 people.',
    price: { monthlyAud: 4.99, yearlyAud: 39 },
    limits: {
      familyMembers: 6,
      privateRecipes: Number.POSITIVE_INFINITY,
      features: { privateCookbook: true, mealPlan: true, mergedShoppingList: true, pdfExport: true },
    },
  },
};

export const FAMILY_FEATURE_COPY: Record<FamilyFeature, { title: string; detail: string }> = {
  privateCookbook: {
    title: 'Private family cookbook',
    detail: 'Recipes and remixes only your family can see, for up to 6 people.',
  },
  mealPlan: {
    title: 'Weekly meal plan',
    detail: 'Plan the week from the family cookbook.',
  },
  mergedShoppingList: {
    title: 'One shopping list for the week',
    detail: 'Ingredients merged across the plan and grouped by supermarket aisle.',
  },
  pdfExport: {
    title: 'Print or PDF cookbook',
    detail: 'Export the family cookbook to print or keep.',
  },
};

export function formatAud(amount: number): string {
  return `A$${amount.toFixed(2).replace(/\.00$/, '')}`;
}

/** Percentage saved by paying yearly instead of 12 monthly payments, rounded down. */
export function yearlySavingPercent(price: PlanPrice): number {
  const monthlyTotal = price.monthlyAud * 12;
  return Math.floor(((monthlyTotal - price.yearlyAud) / monthlyTotal) * 100);
}

export interface LimitCheck {
  allowed: boolean;
  limit: number;
  used: number;
  remaining: number;
  atLimit: boolean;
  /** True when the check would block if limits were enforced. */
  wouldBlock: boolean;
}

/** Checks a numeric limit. While LIMITS_ENFORCED is false, `allowed` is always true. */
export function checkLimit(
  plan: PlanId,
  limit: 'familyMembers' | 'privateRecipes',
  used: number,
  enforced: boolean = LIMITS_ENFORCED
): LimitCheck {
  const max = PLANS[plan].limits[limit];
  const remaining = Math.max(0, max - used);
  const wouldBlock = used >= max;
  return {
    allowed: enforced ? !wouldBlock : true,
    limit: max,
    used,
    remaining,
    atLimit: wouldBlock,
    wouldBlock,
  };
}

export function hasFeature(plan: PlanId, feature: FamilyFeature): boolean {
  return PLANS[plan].limits.features[feature];
}

export function planForSubscription(status: string | null | undefined): PlanId {
  return status === 'active' ? 'family' : 'free';
}
