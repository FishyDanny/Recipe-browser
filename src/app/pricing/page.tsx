import type { Metadata } from 'next';
import Link from 'next/link';
import { Check, Mail } from 'lucide-react';
import {
  FAMILY_FEATURE_COPY,
  LIMITS_ENFORCED,
  PLANS,
  formatAud,
  isFamilyFeatureBuilt,
  yearlySavingPercent,
  type FamilyFeature,
} from '@/lib/plans';

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'RecipeBrowser is free for every cook. A Family plan with a private shared cookbook is planned at A$4.99 a month or A$39 a year, GST included. Payments are not switched on yet.',
};

const FREE_FEATURES = [
  'Save as many recipes as you like',
  'Add, remix and share recipes by code or QR',
  'Cook it the Aussie way: US cups, sticks and °F to Australian measures',
  'Scale servings and cook from your phone in Cook Mode',
  'Family recipe tree and "what changed" between versions',
  'Comments, ratings and following other cooks',
];

const FAMILY_FEATURES: FamilyFeature[] = ['privateCookbook', 'mealPlan', 'mergedShoppingList', 'pdfExport'];

const REGISTER_INTEREST_HREF =
  'mailto:hello.campsitestudio@gmail.com?subject=' + encodeURIComponent('RecipeBrowser Family plan');

export default function PricingPage() {
  const family = PLANS.family;
  const price = family.price;

  return (
    <div className="container mx-auto px-4 py-10 md:py-16 max-w-5xl">
      <header className="max-w-3xl mb-10">
        <p className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-sm font-semibold mb-4">
          Planned pricing
        </p>
        <h1 className="text-4xl md:text-5xl font-bold text-stone-900 leading-tight">
          Free for every cook. A Family plan is on the way.
        </h1>
        <p className="mt-4 text-lg text-stone-700">
          Payments aren&apos;t switched on yet, and nothing on this page can charge you. The Family plan below is what
          we plan to offer once its features are built.
        </p>
      </header>

      <div className="grid md:grid-cols-2 gap-6 mb-14">
        <section aria-labelledby="free-plan" className="rounded-3xl border border-stone-200 bg-white p-6 md:p-8">
          <h2 id="free-plan" className="text-2xl font-bold text-stone-900">
            Free
          </h2>
          <p className="text-stone-700 mt-1">{PLANS.free.summary}</p>
          <p className="mt-5 text-4xl font-bold text-stone-900 font-display">A$0</p>
          <p className="text-sm text-stone-600">Available now</p>
          <ul className="mt-6 space-y-3">
            {FREE_FEATURES.map((feature) => (
              <li key={feature} className="flex gap-3 text-stone-800">
                <Check size={20} className="text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>
          <Link
            href="/register"
            className="mt-8 inline-flex w-full justify-center px-5 py-3 rounded-full bg-stone-900 text-white font-semibold hover:bg-stone-700"
          >
            Create a free account
          </Link>
        </section>

        <section aria-labelledby="family-plan" className="rounded-3xl border-2 border-tomato-600 bg-tomato-50 p-6 md:p-8">
          <div className="flex items-center justify-between gap-3">
            <h2 id="family-plan" className="text-2xl font-bold text-stone-900">
              {family.name}
            </h2>
            <span className="px-3 py-1 rounded-full bg-white border border-tomato-200 text-tomato-800 text-xs font-semibold uppercase tracking-wide">
              Planned
            </span>
          </div>
          <p className="text-stone-700 mt-1">{family.summary}</p>
          {price && (
            <>
              <p className="mt-5 text-4xl font-bold text-stone-900 font-display">
                {formatAud(price.monthlyAud)}
                <span className="text-lg font-normal text-stone-700"> a month</span>
              </p>
              <p className="text-sm text-stone-700">
                or {formatAud(price.yearlyAud)} a year (save {yearlySavingPercent(price)}%). Prices include GST.
              </p>
            </>
          )}
          <ul className="mt-6 space-y-3">
            <li className="flex gap-3 text-stone-800">
              <Check size={20} className="text-tomato-700 shrink-0 mt-0.5" aria-hidden="true" />
              Everything in Free
            </li>
            {FAMILY_FEATURES.map((feature) => (
              <li key={feature} className="flex gap-3 text-stone-800">
                <Check size={20} className="text-tomato-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <span className="font-semibold">{FAMILY_FEATURE_COPY[feature].title}.</span>{' '}
                  {FAMILY_FEATURE_COPY[feature].detail}
                  {isFamilyFeatureBuilt(feature) && (
                    <>
                      {' '}
                      <Link href="/plan" className="text-sm font-semibold text-emerald-800 underline hover:no-underline">
                        Free to try in the beta
                      </Link>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-8 rounded-2xl bg-white border border-tomato-200 p-4">
            <p className="font-semibold text-stone-900">Payments aren&apos;t switched on yet</p>
            <p className="text-sm text-stone-700 mt-1">
              The meal plan and shopping list are built and free for every signed-in cook during the beta. The private
              cookbook and the PDF cookbook are not built yet. Tell us you are interested and we will email you when the
              Family plan is ready. We won&apos;t charge anything without asking first.
            </p>
            <a
              href={REGISTER_INTEREST_HREF}
              className="mt-3 inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-stone-300 bg-white text-stone-900 font-semibold hover:bg-stone-100"
            >
              <Mail size={18} aria-hidden="true" /> Register interest by email
            </a>
          </div>
        </section>
      </div>

      <section aria-labelledby="limits-heading" className="mb-14">
        <h2 id="limits-heading" className="text-2xl font-bold text-stone-900 mb-3">
          Limits
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <table className="w-full text-left">
            <thead className="bg-stone-100 text-stone-800 text-sm">
              <tr>
                <th scope="col" className="p-3 font-semibold">&nbsp;</th>
                <th scope="col" className="p-3 font-semibold">Free</th>
                <th scope="col" className="p-3 font-semibold">Family (planned)</th>
              </tr>
            </thead>
            <tbody className="text-stone-800">
              <tr className="border-t border-stone-200">
                <th scope="row" className="p-3 font-medium">Public recipes, saves and remixes</th>
                <td className="p-3">No limit</td>
                <td className="p-3">No limit</td>
              </tr>
              <tr className="border-t border-stone-200">
                <th scope="row" className="p-3 font-medium">People in a private family cookbook</th>
                <td className="p-3">Not included</td>
                <td className="p-3">Up to {family.limits.familyMembers}</td>
              </tr>
              <tr className="border-t border-stone-200">
                <th scope="row" className="p-3 font-medium">Private recipes and remixes</th>
                <td className="p-3">Not included</td>
                <td className="p-3">No limit</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-stone-600">
          {LIMITS_ENFORCED
            ? 'These limits are enforced.'
            : 'During the free beta these limits are shown but not enforced, and every recipe is public.'}
        </p>
      </section>

      <section aria-labelledby="pricing-questions" className="max-w-3xl">
        <h2 id="pricing-questions" className="text-2xl font-bold text-stone-900 mb-4">
          Questions
        </h2>
        <dl className="space-y-5">
          <div>
            <dt className="font-semibold text-stone-900">Will the free features stay free?</dt>
            <dd className="text-stone-700 mt-1">
              Yes. Saving, sharing, remixing and the Aussie conversion are the point of RecipeBrowser, so they are not
              part of the paid plan.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-stone-900">Is my recipe private?</dt>
            <dd className="text-stone-700 mt-1">
              Not yet. During the beta every recipe is public and can be found by anyone with the link or share code.
              Don&apos;t post anything you want kept in the family until private cookbooks exist.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-stone-900">Do you give nutrition or allergy advice?</dt>
            <dd className="text-stone-700 mt-1">
              No. Recipes are written by home cooks and the conversions are kitchen estimates. Check labels and ask a
              health professional about dietary needs.
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
