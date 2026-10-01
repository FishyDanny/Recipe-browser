import Link from 'next/link'
import { BrandMark } from './BrandMark'

const GROUPS = [
  {
    heading: 'Cook',
    links: [
      { href: '/recipes', label: 'Explore recipes' },
      { href: '/recipes/create', label: 'Share a recipe' },
      { href: '/import', label: 'Import by code' },
    ],
  },
  {
    heading: 'Account',
    links: [
      { href: '/login', label: 'Log in' },
      { href: '/register', label: 'Create an account' },
      { href: '/forgot-password', label: 'Forgot password' },
    ],
  },
  {
    heading: 'RecipeBrowser',
    links: [
      { href: '/about', label: 'About' },
      { href: '/pricing', label: 'Early access' },
      { href: '/privacy', label: 'Privacy' },
      { href: '/terms', label: 'Terms' },
    ],
  },
]

export function Footer() {
  return (
    <footer className="bg-stone-100 border-t border-stone-200">
      <div className="container mx-auto px-6 py-12">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-10">
          <div className="flex flex-col gap-3 max-w-xs">
            <Link href="/" className="flex items-center gap-3 text-stone-900 hover:opacity-80 transition-opacity">
              <BrandMark size={34} />
              <span className="font-display text-xl font-semibold">RecipeBrowser</span>
            </Link>
            <p className="text-sm text-stone-700">
              Family recipes in one place, in Australian measures. Recipes are shared by home cooks; conversions are
              kitchen estimates, not nutrition or allergy advice.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-12 gap-y-8">
            {GROUPS.map((group) => (
              <nav key={group.heading} aria-label={group.heading} className="flex flex-col gap-3">
                <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wider font-sans">{group.heading}</h2>
                <ul className="flex flex-col gap-2">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="text-sm text-stone-700 hover:text-tomato-700 hover:underline">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <p className="mt-10 pt-6 border-t border-stone-200 text-sm text-stone-600">
          &copy; {new Date().getFullYear()} RecipeBrowser. Contact{' '}
          <a href="mailto:hello.campsitestudio@gmail.com" className="underline hover:text-tomato-700">
            hello.campsitestudio@gmail.com
          </a>
        </p>
      </div>
    </footer>
  )
}
