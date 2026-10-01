import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms',
  description: 'The terms for using RecipeBrowser during its free early access.',
};

export default function TermsPage() {
  return (
    <div className="container mx-auto px-4 py-10 md:py-16 max-w-3xl">
      <h1 className="text-4xl font-bold text-stone-900 mb-2">Terms</h1>
      <p className="text-stone-600 mb-8">Last updated 1 October 2026</p>

      <div className="space-y-6 text-stone-800 leading-relaxed">
        <section>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">Using RecipeBrowser</h2>
          <p>
            RecipeBrowser is a free early access build. By creating an account you agree to these terms. You need to be 16 or older
            to create an account.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">Your recipes</h2>
          <p>
            Recipes, photos and comments you post stay yours. By posting them you let us store and show them on
            RecipeBrowser and let other cooks remix them, with a link back to your version. During early access
            everything you post is public. Only post photos you have the right to share, and ask before posting photos of other
            people.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">Conversions and food safety</h2>
          <p>
            Recipes are written by home cooks. Measure conversions are kitchen estimates (for example, a cup of flour
            is taken as 125 g) and oven temperatures are rounded. Nothing on RecipeBrowser is nutrition, allergy or
            food safety advice. Check labels and cook food to safe temperatures.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">Payments</h2>
          <p>
            RecipeBrowser does not take payments. There&apos;s no billing set up, so there&apos;s nothing to pay and no
            card to enter. Every feature is included during early access.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">Behaviour</h2>
          <p>
            Don&apos;t post anything unlawful, abusive or that you copied without permission. We may remove content or
            close accounts that break these terms.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">Your rights</h2>
          <p>
            Nothing in these terms limits your rights under the Australian Consumer Law. As an early access build, the service may
            change or have outages, and we will tell registered cooks by email before any material change to these
            terms.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">Contact</h2>
          <p>
            <a href="mailto:hello.campsitestudio@gmail.com" className="text-tomato-700 underline font-semibold">
              hello.campsitestudio@gmail.com
            </a>
          </p>
        </section>
      </div>
    </div>
  );
}
