/**
 * Plans and their limits, in one place.
 *
 * RecipeBrowser is a free early access build with no billing set up. While
 * EARLY_ACCESS is true every built feature is open to every signed-in cook,
 * including the weekly meal plan and the merged shopping list, and no
 * plan limit is enforced or shown. The plan definitions stay here, typed, so
 * limits can come back by switching EARLY_ACCESS off. The private family
 * cookbook and the PDF cookbook are not built yet.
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

/**
 * The one switch for early access. While it is true there is no billing, so
 * every limit that exists only because of a paid plan is lifted. Safety
 * limits (rate limits, upload sizes) live elsewhere and are not affected.
 */
export const EARLY_ACCESS: boolean = true;

/** Whether payment-only plan limits apply, given the early access switch. */
export function planLimitsEnforced(earlyAccess: boolean = EARLY_ACCESS): boolean {
  return !earlyAccess;
}

/** Payment-only plan limits are off for as long as EARLY_ACCESS is on. */
export const LIMITS_ENFORCED: boolean = planLimitsEnforced();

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
    // No price is set: there is no billing during early access.
    price: null,
    limits: {
      familyMembers: 6,
      privateRecipes: Number.POSITIVE_INFINITY,
      features: { privateCookbook: true, mealPlan: true, mergedShoppingList: true, pdfExport: true },
    },
  },
};

/** Family features that exist today. The rest are planned only. */
export const BUILT_FAMILY_FEATURES: readonly FamilyFeature[] = ['mealPlan', 'mergedShoppingList'];

export function isFamilyFeatureBuilt(feature: FamilyFeature): boolean {
  return BUILT_FAMILY_FEATURES.includes(feature);
}

export const FAMILY_FEATURE_COPY: Record<FamilyFeature, { title: string; detail: string }> = {
  privateCookbook: {
    title: 'Private family cookbook',
    detail: 'Recipes and remixes only your family can see, for up to 6 people.',
  },
  mealPlan: {
    title: 'Weekly meal plan',
    detail: 'Plan breakfast, lunch, dinner and snacks for the week.',
  },
  mergedShoppingList: {
    title: 'One shopping list for the week',
    detail: "Ingredients merged across the week's plan and grouped by supermarket aisle.",
  },
  pdfExport: {
    title: 'Print or PDF cookbook',
    detail: 'Export the family cookbook to print or keep.',
  },
};

export interface LimitCheck {
  allowed: boolean;
  limit: number;
  used: number;
  remaining: number;
  atLimit: boolean;
  /** True when the check would block if limits were enforced. */
  wouldBlock: boolean;
}

/** Checks a numeric limit. While limits are not enforced (early access), `allowed` is always true. */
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

/**
 * The one gate for Family features. While limits are not enforced (early
 * access), every built feature is open to every plan; once they are, only
 * plans that include the feature get it. Features that are not built are
 * never available.
 */
export function canUseFamilyFeature(
  plan: PlanId,
  feature: FamilyFeature,
  enforced: boolean = LIMITS_ENFORCED
): boolean {
  if (!isFamilyFeatureBuilt(feature)) return false;
  return enforced ? hasFeature(plan, feature) : true;
}

export function planForSubscription(status: string | null | undefined): PlanId {
  return status === 'active' ? 'family' : 'free';
}
