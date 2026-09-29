import {
  PLANS,
  LIMITS_ENFORCED,
  checkLimit,
  formatAud,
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
});
