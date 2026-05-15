export interface FeatureAccess {
  unlimitedFavorites: boolean;
  advancedSearch: boolean;
  mealPlanner: boolean;
  shoppingList: boolean;
  nutritionBreakdown: boolean;
  adFreeCookMode: boolean;
  offlineAccess: boolean;
}

const FREE_LIMITS: FeatureAccess = {
  unlimitedFavorites: false,
  advancedSearch: false,
  mealPlanner: false,
  shoppingList: false,
  nutritionBreakdown: false,
  adFreeCookMode: false,
  offlineAccess: false,
};

const PRO_FEATURES: FeatureAccess = {
  unlimitedFavorites: true,
  advancedSearch: true,
  mealPlanner: true,
  shoppingList: true,
  nutritionBreakdown: true,
  adFreeCookMode: true,
  offlineAccess: true,
};

export function getFeatureAccess(subscriptionStatus: string | null | undefined): FeatureAccess {
  if (subscriptionStatus === 'active') {
    return PRO_FEATURES;
  }
  return FREE_LIMITS;
}

export const FREE_FAVORITES_LIMIT = 20;

export function canSaveFavorite(currentCount: number, isPro: boolean): boolean {
  if (isPro) return true;
  return currentCount < FREE_FAVORITES_LIMIT;
}

export async function isProUser(): Promise<boolean> {
  try {
    const res = await fetch('/api/stripe/subscription-status');
    if (!res.ok) return false;
    const data = await res.json();
    return data.isPro === true;
  } catch {
    return false;
  }
}