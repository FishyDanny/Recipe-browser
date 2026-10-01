import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { canUseFamilyFeature, type PlanId } from '@/lib/plans';

interface MealPlanCardProps {
  plan: PlanId;
}

/**
 * Points a cook at the weekly meal plan and shopping list. During early
 * access every cook can use them, so this never shows a plan limit or an
 * upgrade prompt; it renders nothing for a cook who can't use them.
 */
export function MealPlanCard({ plan }: MealPlanCardProps) {
  if (!canUseFamilyFeature(plan, 'mealPlan')) return null;

  return (
    <section
      aria-labelledby="meal-plan-card"
      className="rounded-2xl border border-stone-200 bg-white p-5 mb-8 flex flex-col md:flex-row md:items-center gap-4 justify-between"
    >
      <div className="flex gap-4">
        <CalendarDays size={28} className="text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
        <div>
          <h2 id="meal-plan-card" className="text-lg font-bold text-stone-900">
            This week&apos;s cooking
          </h2>
          <p className="text-stone-700">
            Plan the week&apos;s meals and turn them into one shopping list, grouped by supermarket aisle.
          </p>
          <p className="text-sm text-stone-600 mt-1">
            Included for every cook in RecipeBrowser&apos;s free{' '}
            <Link href="/pricing" className="underline text-tomato-800 hover:no-underline">
              early access
            </Link>
            .
          </p>
        </div>
      </div>
      <Link
        href="/plan"
        className="shrink-0 inline-flex justify-center px-5 py-2.5 rounded-full bg-emerald-700 text-white font-semibold hover:bg-emerald-800"
      >
        Plan this week
      </Link>
    </section>
  );
}
