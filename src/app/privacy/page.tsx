import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy - Recipe Browser',
  description: 'Read the Recipe Browser privacy policy. Learn how we collect, use, and protect your personal data.',
  openGraph: {
    title: 'Privacy Policy - Recipe Browser',
    description: 'Read the Recipe Browser privacy policy. Learn how we collect, use, and protect your personal data.',
  },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4 py-12">
      <div className="bg-white p-8 rounded-3xl shadow-lg border border-stone-100 w-full max-w-3xl">
        <h1 className="text-3xl font-bold text-stone-800 mb-6">
          Privacy Policy
        </h1>

        <p className="text-stone-600 mb-6">
          Last updated: May 2026
        </p>

        <h2 className="text-xl font-semibold text-stone-800 mb-3">
          Data We Collect
        </h2>
        <p className="text-stone-600 mb-6">
          When you create an account, we store your name and email address. We also
          keep the recipes and collections you save. We do not collect any data
          from third-party analytics services beyond basic, anonymised page view
          counts.
        </p>

        <h2 className="text-xl font-semibold text-stone-800 mb-3">
          How We Use Your Data
        </h2>
        <p className="text-stone-600 mb-6">
          Your data is used solely to provide the Recipe Browser service. That
          means powering your profile, showing your saved recipes, and sending
          you transactional emails such as password resets. We never sell your
          personal information to advertisers.
        </p>

        <h2 className="text-xl font-semibold text-stone-800 mb-3">Cookies</h2>
        <p className="text-stone-600 mb-6">
          We use cookies to keep you logged in and to remember your preferences.
          We do not use tracking cookies from ad networks. You can disable
          cookies in your browser settings, though some features of the site may
          not work without them.
        </p>

        <h2 className="text-xl font-semibold text-stone-800 mb-3">
          Third Parties
        </h2>
        <p className="text-stone-600 mb-6">
          We use a managed database provider to store your data securely. We do
          not share your personal data with any other third parties unless
          required by law.
        </p>

        <h2 className="text-xl font-semibold text-stone-800 mb-3">Contact</h2>
        <p className="text-stone-600 mb-8">
          If you have questions about this policy, reach out to us at
          privacy@recipebrowser.app.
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