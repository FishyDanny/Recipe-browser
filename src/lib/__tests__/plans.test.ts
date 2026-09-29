import {
  PLANS,
  LIMITS_ENFORCED,
  canUseFamilyFeature,
  checkLimit,
  formatAud,
  isFamilyFeatureBuilt,
  hasFeature,
  planForSubscription,
  yearlySavingPercent,
} from '../plans';

describe('plans', () => {
  it('prices the Family plan in AUD with GST included', () => {
    expect(PLANS.family.price).toEqual({ monthlyAud: 4.99, yearlyAud: 39 });
    expect(formatAud(4.99)).toBe('A$4.99');
    expect(formatAud(39)).toBe('A$39');
    expect(yearlySavingPercent({ monthlyAud: 4.99, yearlyAud: 39 })).toBe(34);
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

  it('only displays limits during the free beta', () => {
    expect(LIMITS_ENFORCED).toBe(false);
    const check = checkLimit('free', 'familyMembers', 0);
    expect(check).toMatchObject({ allowed: true, wouldBlock: true, limit: 0 });
  });

  it('maps subscription status to a plan', () => {
    expect(planForSubscription('active')).toBe('family');
    expect(planForSubscription('past_due')).toBe('free');
    expect(planForSubscription(null)).toBe('free');
  });

  it('opens built Family features to everyone while limits are not enforced', () => {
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
