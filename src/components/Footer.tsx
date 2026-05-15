import Link from 'next/link'
import Image from 'next/image'

const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/recipes', label: 'Recipes' },
  { href: '/recipes/create', label: 'Share a Recipe' },
  { href: '/login', label: 'Login' },
  { href: '/register', label: 'Register' },
  { href: '/forgot-password', label: 'Forgot Password' },
  { href: '/pro', label: 'Pro' },
  { href: '/about', label: 'About' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
]

export function Footer() {
  return (
    <footer className="bg-stone-50 border-t border-stone-200">
      <div className="container mx-auto px-6 py-12 md:py-16">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-8">
          <div className="flex flex-col gap-3">
            <Link href="/" className="flex items-center gap-3 text-emerald-800 font-bold text-xl hover:opacity-80 transition-opacity">
              <Image src="/pestle-mortar-logo.png" alt="Recipe Browser Logo" width={40} height={40} className="rounded-xl shadow-sm flex-shrink-0" />
              <span className="tracking-tight">Recipe Browser</span>
            </Link>
            <p className="text-sm text-stone-400 max-w-xs">
              An organic recipe sharing community. Discover, share, and enjoy wholesome meals.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-12 gap-y-6 md:gap-x-16">
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-stone-600 uppercase tracking-wider">Discover</h3>
              <ul className="flex flex-col gap-2">
                {navLinks.slice(0, 3).map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-stone-400 hover:text-emerald-600 transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-stone-600 uppercase tracking-wider">Account</h3>
              <ul className="flex flex-col gap-2">
                {navLinks.slice(3, 7).map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-stone-400 hover:text-emerald-600 transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-stone-600 uppercase tracking-wider">Company</h3>
              <ul className="flex flex-col gap-2">
                {navLinks.slice(7).map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-stone-400 hover:text-emerald-600 transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-stone-200 text-center md:text-left">
          <p className="text-sm text-stone-400">&copy; {new Date().getFullYear()} Recipe Browser</p>
        </div>
      </div>
    </footer>
  )
}
