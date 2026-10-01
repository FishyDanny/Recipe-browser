import type { Metadata } from 'next';
import Link from 'next/link';
import { Check, Mail } from 'lucide-react';
import { FAMILY_FEATURE_COPY, isFamilyFeatureBuilt, type FamilyFeature } from '@/lib/plans';

export const metadata: Metadata = {
  title: 'Early access',
  description:
    "RecipeBrowser is a free early access build. There's no billing set up, so there's nothing to pay and no card to enter, and every feature is included.",
};

const INCLUDED_FEATURES = [
  'Save as many recipes as you like',
  'Add, remix and share recipes by code or QR',
  'Cook it the Aussie way: US cups, sticks and °F to Australian measures',
  'Scale servings and cook from your phone in Cook Mode',
  'Family recipe tree and "what changed" between versions',
  'Comments, ratings and following other cooks',
];

const FAMILY_FEATURES: FamilyFeature[] = ['mealPlan', 'mergedShoppingList', 'privateCookbook', 'pdfExport'];

const FEEDBACK_HREF =
  'mailto:hello.campsitestudio@gmail.com?subject=' + encodeURIComponent('RecipeBrowser early access feedback');

export default function EarlyAccessPage() {
  const built = FAMILY_FEATURES.filter((feature) => isFamilyFeatureBuilt(feature));
  const inProgress = FAMILY_FEATURES.filter((feature) => !isFamilyFeatureBuilt(feature));

  return (
    <div className="container mx-auto px-4 py-10 md:py-16 max-w-4xl">
      <header className="max-w-3xl mb-10">
        <p className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-sm font-semibold mb-4">
          Early access
        </p>
        <h1 className="text-4xl md:text-5xl font-bold text-stone-900 leading-tight">
          RecipeBrowser is a free early access build.
        </h1>
        <p className="mt-4 text-lg text-stone-700">
          There&apos;s no billing set up, so there&apos;s nothing to pay and no card to enter. Every feature is included
          while RecipeBrowser is in early access.
        </p>
        <p className="mt-3 text-stone-700">
          It&apos;s still being worked on, so things may change. If something doesn&apos;t work the way your kitchen does,
          we&apos;d like to hear about it.
        </p>
      </header>

      <section aria-labelledby="included-heading" className="rounded-3xl border border-stone-200 bg-white p-6 md:p-8 mb-8">
        <h2 id="included-heading" className="text-2xl font-bold text-stone-900">
          What&apos;s included
        </h2>
        <ul className="mt-5 space-y-3">
          {INCLUDED_FEATURES.map((feature) => (
            <li key={feature} className="flex gap-3 text-stone-800">
              <Check size={20} className="text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              {feature}
            </li>
          ))}
          {built.map((feature) => (
            <li key={feature} className="flex gap-3 text-stone-800">
              <Check size={20} className="text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <span className="font-semibold">{FAMILY_FEATURE_COPY[feature].title}.</span>{' '}
                {FAMILY_FEATURE_COPY[feature].detail}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <Link
            href="/register"
            className="inline-flex justify-center px-5 py-3 rounded-full bg-stone-900 text-white font-semibold hover:bg-stone-700"
          >
            Create a free account
          </Link>
          <Link
            href="/plan"
            className="inline-flex justify-center px-5 py-3 rounded-full border border-stone-300 bg-white text-stone-900 font-semibold hover:bg-stone-100"
          >
            Plan this week
          </Link>
        </div>
      </section>

      {inProgress.length > 0 && (
        <section aria-labelledby="in-progress-heading" className="rounded-3xl border border-stone-200 bg-stone-50 p-6 md:p-8 mb-8">
          <h2 id="in-progress-heading" className="text-2xl font-bold text-stone-900">
            Still being built
          </h2>
          <ul className="mt-5 space-y-3 text-stone-800">
            {inProgress.map((feature) => (
              <li key={feature}>
                <span className="font-semibold">{FAMILY_FEATURE_COPY[feature].title}.</span>{' '}
                {FAMILY_FEATURE_COPY[feature].detail}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-stone-600">
            Until private cookbooks exist, every recipe, remix and family tree is public.
          </p>
        </section>
      )}

      <section aria-labelledby="feedback-heading" className="rounded-3xl border-2 border-tomato-600 bg-tomato-50 p-6 md:p-8 mb-14">
        <h2 id="feedback-heading" className="text-2xl font-bold text-stone-900">
          Feedback is welcome
        </h2>
        <p className="text-stone-700 mt-2">
          Tell us what&apos;s missing, what&apos;s confusing or which conversion looks wrong. Email{' '}
          <a href={FEEDBACK_HREF} className="text-tomato-700 underline font-semibold break-words">
            hello.campsitestudio@gmail.com
          </a>
          .
        </p>
        <a
          href={FEEDBACK_HREF}
          className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-stone-300 bg-white text-stone-900 font-semibold hover:bg-stone-100"
        >
          <Mail size={18} aria-hidden="true" /> Send feedback by email
        </a>
      </section>

      <section aria-labelledby="early-access-questions" className="max-w-3xl">
        <h2 id="early-access-questions" className="text-2xl font-bold text-stone-900 mb-4">
          Questions
        </h2>
        <dl className="space-y-5">
          <div>
            <dt className="font-semibold text-stone-900">Do I need a card to sign up?</dt>
            <dd className="text-stone-700 mt-1">
              No. There&apos;s no billing set up, so nothing asks for a card and nothing can charge you.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-stone-900">Is my recipe private?</dt>
            <dd className="text-stone-700 mt-1">
              Not yet. During early access every recipe is public and can be found by anyone with the link or share
              code. Don&apos;t post anything you want kept in the family until private cookbooks exist.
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
