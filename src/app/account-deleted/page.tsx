import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Account deleted',
  robots: { index: false },
};

export default function AccountDeletedPage() {
  return (
    <div className="container mx-auto px-4 py-16 max-w-xl text-center">
      <h1 className="text-4xl font-bold text-stone-900 mb-4">Your account is deleted</h1>
      <p className="text-stone-700 mb-8">
        Your account, recipes, comments and everything else you added have been removed, and you have been signed out.
        Thanks for cooking with us.
      </p>
      <Link
        href="/"
        className="inline-flex justify-center px-6 py-3 rounded-full bg-stone-900 text-white font-semibold hover:bg-stone-800"
      >
        Back to the home page
      </Link>
    </div>
  );
}
