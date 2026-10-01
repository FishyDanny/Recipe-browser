import {
  PLANS,
  EARLY_ACCESS,
  LIMITS_ENFORCED,
  canUseFamilyFeature,
  checkLimit,
  isFamilyFeatureBuilt,
  hasFeature,
  planForSubscription,
  planLimitsEnforced,
} from '../plans';

describe('plans', () => {
  it('sets no price on any plan during early access', () => {
    expect(EARLY_ACCESS).toBe(true);
    expect(PLANS.free.price).toBeNull();
    expect(PLANS.family.price).toBeNull();
  });

  it('lifts every payment-only limit while EARLY_ACCESS is on', () => {
    expect(planLimitsEnforced(true)).toBe(false);
    expect(LIMITS_ENFORCED).toBe(false);
    // A free cook gets the built Family features and is never blocked by a plan cap.
    expect(canUseFamilyFeature('free', 'mealPlan')).toBe(true);
    expect(canUseFamilyFeature('free', 'mergedShoppingList')).toBe(true);
    expect(checkLimit('free', 'familyMembers', 0).allowed).toBe(true);
    expect(checkLimit('free', 'privateRecipes', 50).allowed).toBe(true);
  });

  it('brings the plan limits back when EARLY_ACCESS is switched off', () => {
    const enforced = planLimitsEnforced(false);
    expect(enforced).toBe(true);
    expect(canUseFamilyFeature('free', 'mealPlan', enforced)).toBe(false);
    expect(checkLimit('free', 'familyMembers', 0, enforced).allowed).toBe(false);
  });

  it('keeps every social feature free: the free plan has no family features and no caps on social use', () => {
    expect(PLANS.free.price).toBeNull();
    expect(hasFeature('free', 'privateCookbook')).toBe(false);
    expect(hasFeature('family', 'privateCookbook')).toBe(true);
    expect(hasFeature('family', 'pdfExport')).toBe(true);
  });

  it('caps a family cookbook at 6 people', () => {
    const five = checkLimit('family', 'familyMembers', 5, true);
    expect(five).toMatchObject({ allowed: true, remaining: 1, atLimit: false });
    const six = checkLimit('family', 'familyMembers', 6, true);
    expect(six).toMatchObject({ allowed: false, remaining: 0, atLimit: true });
  });

  it('reports what a limit would do without blocking during early access', () => {
    const check = checkLimit('free', 'familyMembers', 0);
    expect(check).toMatchObject({ allowed: true, wouldBlock: true, limit: 0 });
  });

  it('maps subscription status to a plan', () => {
    expect(planForSubscription('active')).toBe('family');
    expect(planForSubscription('past_due')).toBe('free');
    expect(planForSubscription(null)).toBe('free');
  });

  it('opens built Family features to everyone during early access', () => {
    expect(canUseFamilyFeature('free', 'mealPlan')).toBe(true);
    expect(canUseFamilyFeature('free', 'mergedShoppingList')).toBe(true);
    expect(canUseFamilyFeature('family', 'mealPlan')).toBe(true);
  });

  it('keeps built Family features to the Family plan once limits are enforced', () => {
    expect(canUseFamilyFeature('free', 'mealPlan', true)).toBe(false);
    expect(canUseFamilyFeature('free', 'mergedShoppingList', true)).toBe(false);
    expect(canUseFamilyFeature('family', 'mealPlan', true)).toBe(true);
    expect(canUseFamilyFeature('family', 'mergedShoppingList', true)).toBe(true);
  });

  it('never opens a Family feature that is not built', () => {
    expect(isFamilyFeatureBuilt('privateCookbook')).toBe(false);
    expect(isFamilyFeatureBuilt('pdfExport')).toBe(false);
    for (const enforced of [true, false]) {
      expect(canUseFamilyFeature('family', 'privateCookbook', enforced)).toBe(false);
      expect(canUseFamilyFeature('family', 'pdfExport', enforced)).toBe(false);
    }
  });
});
