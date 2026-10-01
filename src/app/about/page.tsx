import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About',
  description:
    'RecipeBrowser keeps a family’s recipes in one place, converts US recipes to Australian measures and shows how each version has changed.',
};

export default function AboutPage() {
  return (
    <div className="container mx-auto px-4 py-10 md:py-16 max-w-3xl">
      <h1 className="text-4xl font-bold text-stone-900 mb-6">About RecipeBrowser</h1>

      <div className="space-y-6 text-stone-700 text-lg leading-relaxed">
        <p>
          RecipeBrowser is for the person in the family who keeps the recipes: the screenshots of US food blogs, the
          photo of Mum&apos;s handwritten card in the group chat, the version your sister swears is better.
        </p>

        <h2 className="text-2xl font-bold text-stone-900 pt-2">What it does</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li>Keeps each recipe in one place, with servings you can scale and a Cook Mode for the phone on the bench.</li>
          <li>
            Converts US recipes the Aussie way: US cups and sticks become grams and millilitres, spoons become
            Australian spoons, °F becomes °C, and names like heavy cream and cilantro become thickened cream and
            coriander.
          </li>
          <li>
            Links every remix back to the recipe it came from, so you can see the whole family recipe tree and exactly
            what changed between versions.
          </li>
          <li>Hands a recipe to someone else with an 8-character code or a QR code.</li>
        </ul>

        <h2 className="text-2xl font-bold text-stone-900 pt-2">What it is not</h2>
        <p>
          Recipes are written by home cooks. Conversions are kitchen estimates (a cup of flour is weighed at 125 g, for
          example), and nothing here is nutrition, allergy or food safety advice. During early access every recipe
          is public, so don&apos;t post anything you want kept within the family yet.
        </p>

        <h2 className="text-2xl font-bold text-stone-900 pt-2">Contact</h2>
        <p>
          Questions or problems:{' '}
          <a href="mailto:hello.campsitestudio@gmail.com" className="text-tomato-700 underline font-semibold">
            hello.campsitestudio@gmail.com
          </a>
          . RecipeBrowser is a free early access build with no billing set up; see{' '}
          <Link href="/pricing" className="text-tomato-700 underline font-semibold">
            early access
          </Link>{' '}
          for what&apos;s included.
        </p>
      </div>
    </div>
  );
}
