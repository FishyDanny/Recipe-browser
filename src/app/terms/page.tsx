import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service - Recipe Browser',
  description: 'Read the Recipe Browser terms of service. Understand your rights and responsibilities when using our platform.',
  openGraph: {
    title: 'Terms of Service - Recipe Browser',
    description: 'Read the Recipe Browser terms of service. Understand your rights and responsibilities when using our platform.',
  },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4 py-12">
      <div className="bg-white p-8 rounded-3xl shadow-lg border border-stone-100 w-full max-w-3xl">
        <h1 className="text-3xl font-bold text-stone-800 mb-6">
          Terms of Service
        </h1>

        <p className="text-stone-600 mb-6">
          Last updated: May 2026
        </p>

        <h2 className="text-xl font-semibold text-stone-800 mb-3">
          Acceptance of Terms
        </h2>
        <p className="text-stone-600 mb-6">
          By creating an account or using Recipe Browser, you agree to these
          terms. If you do not agree, please do not use the service.
        </p>

        <h2 className="text-xl font-semibold text-stone-800 mb-3">
          User Content
        </h2>
        <p className="text-stone-600 mb-6">
          Recipes and other content you publish on Recipe Browser remain yours.
          By sharing a recipe publicly, you grant us a licence to display and
          distribute it within the platform. You are responsible for making sure
          your content does not infringe on anyone else&apos;s rights.
        </p>

        <h2 className="text-xl font-semibold text-stone-800 mb-3">
          Disclaimers
        </h2>
        <p className="text-stone-600 mb-6">
          Recipe Browser is provided as is, without warranties of any kind. We
          do not guarantee the accuracy of recipes, cooking times, or nutritional
          information. Use your own judgement and take appropriate safety
          precautions when preparing food.
        </p>

        <h2 className="text-xl font-semibold text-stone-800 mb-3">
          Changes to These Terms
        </h2>
        <p className="text-stone-600 mb-8">
          We may update these terms from time to time. We will notify registered
          users by email when material changes are made. Continued use of the
          service after changes take effect constitutes acceptance of the revised
          terms.
        </p>

        <Link
          href="/"
          className="inline-block text-emerald-600 font-semibold hover:underline"
        >
          &larr; Back to Home
        </Link>
      </div>
    </div>
  );
}