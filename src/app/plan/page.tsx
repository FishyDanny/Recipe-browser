import Link from 'next/link';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth-utils';
import { canUseFeature } from '@/lib/server/family-access';
import { LIMITS_ENFORCED } from '@/lib/plans';
import { PlanWorkspace } from '@/components/PlanWorkspace';

export const metadata: Metadata = {
  title: 'Meal plan and shopping list',
  description: 'Plan the week and turn it into one shopping list, grouped by aisle.',
  robots: { index: false },
};

export default async function PlanPage() {
  const session = await getSession();
  if (!session) redirect('/login?callbackUrl=%2Fplan');

  const allowed = await canUseFeature(session.user.id, 'mealPlan');

  return (
    <div className="container mx-auto px-4 py-8 md:py-12">
      <header className="mb-8 max-w-3xl">
        <h1 className="text-4xl font-bold text-stone-900">This week&apos;s cooking</h1>
        <p className="text-stone-700 mt-2">
          Plan meals for the week, then turn them into one shopping list grouped by supermarket aisle.
        </p>
        {!LIMITS_ENFORCED && (
          <p className="text-sm text-stone-600 mt-2">
            Part of the planned{' '}
            <Link href="/pricing" className="underline text-tomato-800 hover:no-underline">
              Family plan
            </Link>
            , free for everyone while RecipeBrowser is in beta. Your plan and list are private to you.
          </p>
        )}
      </header>

      {allowed ? (
        <PlanWorkspace />
      ) : (
        <section className="rounded-2xl border border-stone-200 bg-white p-6 max-w-xl">
          <h2 className="text-xl font-bold text-stone-900">Part of the Family plan</h2>
          <p className="text-stone-700 mt-2">The weekly meal plan and shopping list come with the Family plan.</p>
          <Link
            href="/pricing"
            className="mt-4 inline-flex px-5 py-2.5 rounded-full border border-stone-300 bg-white text-stone-900 font-semibold hover:bg-stone-100"
          >
            See planned pricing
          </Link>
        </section>
      )}
    </div>
  );
}
