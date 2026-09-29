import type { Metadata, Viewport } from 'next'
import './globals.css'
import Link from 'next/link'
import { DM_Sans, Fraunces } from 'next/font/google'
import { Home, Search as SearchIcon, PlusCircle, QrCode, Compass } from 'lucide-react'
import { SearchBar } from '@/components/SearchBar'
import { NavUserMenu } from '@/components/NavUserMenu'
import { MobileMeLink } from '@/components/MobileMeLink'
import { BrandMark } from '@/components/BrandMark'
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import { ToastProvider } from '@/components/ToastProvider'
import { Footer } from '@/components/Footer'

const bodyFont = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
})

const displayFont = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
})

const SITE_DESCRIPTION =
  "Keep your family's recipes in one place, convert US recipes to Australian cups, spoons and °C, and see how each version has changed."

/** The public address of the site, used for canonical and share links. */
function siteUrl(): URL {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || process.env.BETTER_AUTH_URL || 'http://localhost:3000';
  try {
    return new URL(raw.replace(/^["']|["']$/g, ''));
  } catch {
    return new URL('http://localhost:3000');
  }
}

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: {
    default: 'RecipeBrowser: family recipes in Australian measures',
    template: '%s | RecipeBrowser',
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    title: 'RecipeBrowser',
    description: SITE_DESCRIPTION,
    siteName: 'RecipeBrowser',
    type: 'website',
    locale: 'en_AU',
  },
  twitter: {
    card: 'summary',
    title: 'RecipeBrowser',
    description: SITE_DESCRIPTION,
  },
}

export const viewport: Viewport = {
  themeColor: '#faf6f0',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en-AU" className={`${bodyFont.variable} ${displayFont.variable}`}>
      <body className="antialiased pb-20 md:pb-0 md:pt-20">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:bg-white focus:text-stone-900 focus:px-4 focus:py-2 focus:rounded-lg focus:shadow"
        >
          Skip to content
        </a>

        {/* Desktop top bar */}
        <header className="hidden md:block fixed top-0 left-0 right-0 bg-stone-50/95 border-b border-stone-200 z-50">
          <nav aria-label="Main" className="container mx-auto px-6 h-20 flex items-center justify-between gap-6">
            <Link href="/" className="flex items-center gap-3 text-stone-900 hover:opacity-80 transition-opacity shrink-0">
              <BrandMark size={38} />
              <span className="font-display text-2xl font-semibold tracking-tight">RecipeBrowser</span>
            </Link>

            <div className="flex-1 max-w-lg">
              <SearchBar />
            </div>

            <div className="flex items-center gap-6">
              <div className="flex gap-5 items-center border-r border-stone-200 pr-6">
                <NavLink href="/" icon={<Home size={18} aria-hidden="true" />} label="Home" />
                <NavLink href="/recipes" icon={<SearchIcon size={18} aria-hidden="true" />} label="Explore" />
                <NavLink href="/recipes/create" icon={<PlusCircle size={18} aria-hidden="true" />} label="Share" />
                <NavLink href="/import" icon={<QrCode size={18} aria-hidden="true" />} label="Import" />
              </div>
              <NavUserMenu />
            </div>
          </nav>
        </header>

        {/* Mobile bottom bar */}
        <nav
          aria-label="Main"
          className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-stone-200 z-50"
        >
          <div className="h-20 px-2 flex w-full justify-around items-center">
            <NavLink href="/" icon={<Home size={24} aria-hidden="true" />} label="Home" />
            <NavLink href="/recipes" icon={<Compass size={24} aria-hidden="true" />} label="Explore" />
            <Link
              href="/recipes/create"
              aria-label="Share a recipe"
              className="-mt-8 bg-tomato-600 text-white p-4 rounded-full shadow-lg flex items-center justify-center hover:bg-tomato-700 transition-colors"
            >
              <PlusCircle size={28} aria-hidden="true" />
            </Link>
            <NavLink href="/import" icon={<QrCode size={24} aria-hidden="true" />} label="Import" />
            <MobileMeLink />
          </div>
        </nav>

        <ToastProvider>
          <NuqsAdapter>
            <main id="main-content" tabIndex={-1} className="outline-none">
              {children}
            </main>
          </NuqsAdapter>
        </ToastProvider>
        <Footer />
      </body>
    </html>
  )
}

function NavLink({ href, icon, label }: { href: string, icon: React.ReactNode, label: string }) {
  return (
    <Link
      href={href}
      className="flex flex-col md:flex-row items-center gap-1 md:gap-2 text-stone-600 hover:text-tomato-700 transition-colors py-2 px-1 min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 justify-center rounded-lg"
    >
      {icon}
      <span className="text-xs md:text-sm font-medium">{label}</span>
    </Link>
  )
}
