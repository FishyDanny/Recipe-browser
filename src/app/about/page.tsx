import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About - Recipe Browser',
  description: 'Learn about Recipe Browser, a community-driven platform for discovering, sharing, and organising recipes from around the world.',
  openGraph: {
    title: 'About - Recipe Browser',
    description: 'Learn about Recipe Browser, a community-driven platform for discovering, sharing, and organising recipes from around the world.',
  },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4 py-12">
      <div className="bg-white p-8 rounded-3xl shadow-lg border border-stone-100 w-full max-w-3xl">
        <h1 className="text-3xl font-bold text-stone-800 mb-6">
          Welcome to Recipe Browser
        </h1>

        <p className="text-stone-600 mb-6">
          Recipe Browser is a community-driven platform for discovering, sharing,
          and organising recipes from around the world. Whether you are a seasoned
          chef or just starting out in the kitchen, we give you the tools to save
          your favourite meals and share them with others.
        </p>

        <h2 className="text-xl font-semibold text-stone-800 mb-3">Our Mission</h2>
        <p className="text-stone-600 mb-6">
          We believe cooking should be accessible to everyone. Recipe Browser
          removes the noise of ad-heavy recipe blogs and puts the food front and
          centre. No pop-ups, no long backstories, just the recipes you need,
          shared by real home cooks.
        </p>

        <h2 className="text-xl font-semibold text-stone-800 mb-3">How It Works</h2>
        <ul className="list-disc list-inside text-stone-600 space-y-2 mb-8">
          <li>
            <strong>Create an account</strong> to save recipes and build your
            personal collection.
          </li>
          <li>
            <strong>Browse recipes</strong> shared by the community, filtered by
            cuisine, dietary needs, or cooking time.
          </li>
          <li>
            <strong>Share your own recipes</strong> with step-by-step instructions
            and ingredient lists.
          </li>
          <li>
            <strong>Favourite and organise</strong> recipes into collections so
            you can always find what you need.
          </li>
        </ul>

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