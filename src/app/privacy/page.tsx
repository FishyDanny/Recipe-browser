import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What RecipeBrowser collects, why, who processes it and how to get it changed or deleted.',
};

export default function PrivacyPage() {
  return (
    <div className="container mx-auto px-4 py-10 md:py-16 max-w-3xl">
      <h1 className="text-4xl font-bold text-stone-900 mb-2">Privacy</h1>
      <p className="text-stone-600 mb-8">Last updated 1 October 2026</p>

      <div className="space-y-6 text-stone-800 leading-relaxed">
        <p>
          We handle personal information in line with the Australian Privacy Principles. This page says what we
          collect, why, and what you can ask us to do with it.
        </p>

        <section>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">What we collect</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>Your name, email address and a scrambled (hashed) password when you create an account.</li>
            <li>The recipes, photos, comments, ratings, likes and saves you post, and who you follow.</li>
            <li>An optional profile photo and bio.</li>
            <li>Sign-in session records, including IP address and browser, to keep your account secure.</li>
          </ul>
          <p className="mt-2">
            During early access, recipes, comments, profiles and photos you post are public. Please don&apos;t post photos
            of other people, especially children, without their permission.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">Who processes it</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>Our hosting and database provider stores the site and its data.</li>
            <li>Resend sends account emails such as password resets, when email is switched on.</li>
            <li>Sentry receives error reports, when error monitoring is switched on, to help us fix problems.</li>
            <li>No payment provider is used. RecipeBrowser is a free early access build with no billing set up, so no payment data is collected.</li>
          </ul>
          <p className="mt-2">Some of these providers store data outside Australia. We don&apos;t sell personal information or use it for advertising.</p>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">Access, correction and deletion</h2>
          <p>
            You can edit your profile and delete your recipes and comments yourself. Under &ldquo;Your data&rdquo; on your
            profile page you can also:
          </p>
          <ul className="list-disc pl-6 space-y-1 mt-2">
            <li>
              download a copy of everything you have added (profile, recipes, comments, ratings, likes, saves, follows,
              meal plan and shopping list) as a JSON file, and
            </li>
            <li>
              delete your account. You confirm with your password, and your account and everything listed above is
              removed straight away. Remixes other cooks made of your recipes stay, without the link back to yours.
            </li>
          </ul>
          <p className="mt-2">If you can&apos;t sign in, email us and we will help within 30 days.</p>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">Contact and complaints</h2>
          <p>
            Email{' '}
            <a href="mailto:hello.campsitestudio@gmail.com" className="text-tomato-700 underline font-semibold">
              hello.campsitestudio@gmail.com
            </a>
            . If you are not happy with our answer, you can contact the Office of the Australian Information
            Commissioner at oaic.gov.au.
          </p>
        </section>
      </div>
    </div>
  );
}
