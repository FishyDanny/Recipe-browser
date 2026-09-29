import Link from 'next/link';
import { Users } from 'lucide-react';
import { canUseFamilyFeature, checkLimit, LIMITS_ENFORCED, PLANS, formatAud, type PlanId } from '@/lib/plans';

interface FamilyPlanCardProps {
  plan: PlanId;
  /** People already sharing this cook's family cookbook, the cook included. */
  familyMembers: number;
}

/**
 * Shows where a cook stands against the Family plan's limit, what the
 * planned plan would add, and a way into the Family features that are built.
 */
export function FamilyPlanCard({ plan, familyMembers }: FamilyPlanCardProps) {
  const family = PLANS.family;
  const current = checkLimit(plan, 'familyMembers', familyMembers);
  const hasFamilyPlan = plan === 'family';
  const canPlan = canUseFamilyFeature(plan, 'mealPlan');

  return (
    <section
      aria-labelledby="family-plan-card"
      className="rounded-2xl border border-stone-200 bg-white p-5 mb-8 flex flex-col md:flex-row md:items-center gap-4 justify-between"
    >
      <div className="flex gap-4">
        <Users size={28} className="text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
        <div>
          <h2 id="family-plan-card" className="text-lg font-bold text-stone-900">
            Private family cookbook
          </h2>
          {hasFamilyPlan ? (
            <p className="text-stone-700">
              {familyMembers} of {current.limit} people in your family cookbook.
            </p>
          ) : (
            <p className="text-stone-700">
              Not included in the free plan. The planned Family plan shares a private cookbook with up to{' '}
              {family.limits.familyMembers} people
              {family.price ? ` for ${formatAud(family.price.monthlyAud)} a month` : ''}.
            </p>
          )}
          {!LIMITS_ENFORCED && (
            <p className="text-sm text-stone-600 mt-1">
              Free beta: the private cookbook is planned, not built yet, and nothing is charged.
            </p>
          )}
          {canPlan && (
            <p className="text-stone-700 mt-2">
              The weekly meal plan and shopping list from the Family plan are ready
              {LIMITS_ENFORCED ? '.' : ', free while we are in beta.'}
            </p>
          )}
        </div>
      </div>
      <div className="shrink-0 flex flex-col sm:flex-row md:flex-col gap-2">
        {canPlan && (
          <Link
            href="/plan"
            className="inline-flex justify-center px-5 py-2.5 rounded-full bg-emerald-700 text-white font-semibold hover:bg-emerald-800"
          >
            Plan this week
          </Link>
        )}
        {!hasFamilyPlan && (
          <Link
            href="/pricing"
            className="inline-flex justify-center px-5 py-2.5 rounded-full border border-stone-300 bg-white text-stone-900 font-semibold hover:bg-stone-100"
          >
            See planned pricing
          </Link>
        )}
      </div>
    </section>
  );
}
