import type { Metadata, Viewport } from 'next'
import './globals.css'
import Link from 'next/link'
import { DM_Sans, DM_Serif_Display } from 'next/font/google'
import { Home, PlusCircle, QrCode, Compass } from 'lucide-react'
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

// DM Serif Display ships one weight; the italic is loaded for the index-card covers.
const displayFont = DM_Serif_Display({
  weight: '400',
  style: ['normal', 'italic'],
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
  themeColor: '#fffcf8',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en-AU" className={`${bodyFont.variable} ${displayFont.variable}`}>
      <body className="antialiased pb-20 md:pb-0 md:pt-24">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:bg-white focus:text-stone-900 focus:px-4 focus:py-2 focus:rounded-lg focus:shadow"
        >
          Skip to content
        </a>

        {/* Desktop: floating pill nav */}
        <header className="hidden md:block fixed top-4 inset-x-0 z-50 px-4">
          <nav
            aria-label="Main"
            className="max-w-6xl mx-auto h-16 bg-white/95 rounded-full border border-terra/15 shadow-sm pl-3 pr-3 flex items-center justify-between gap-3 lg:gap-6"
          >
            <Link href="/" className="flex items-center gap-2.5 text-stone-900 hover:opacity-80 transition-opacity shrink-0 rounded-full">
              <BrandMark size={36} />
              <span className="sr-only lg:not-sr-only font-display text-2xl tracking-tight">RecipeBrowser</span>
            </Link>

            <div className="flex-1 min-w-0 max-w-sm">
              <SearchBar />
            </div>

            <div className="flex items-center gap-2 lg:gap-3 shrink-0">
              <div className="flex items-center gap-0.5 lg:gap-1 border-r border-terra/15 pr-2 lg:pr-3">
                <PillLink href="/" label="Home" />
                <PillLink href="/recipes" label="Explore" />
                <PillLink href="/recipes/create" label="Share" />
                <PillLink href="/import" label="Import" />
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

interface NavLinkProps {
  href: string
  label: string
}

/** A text link in the desktop pill nav. */
function PillLink({ href, label }: NavLinkProps) {
  return (
    <Link
      href={href}
      className="px-3 lg:px-4 py-2 rounded-full text-sm font-medium text-stone-700 hover:bg-stone-100 hover:text-tomato-700 transition-colors"
    >
      {label}
    </Link>
  )
}

/** An icon and label tab in the mobile bottom bar. */
function NavLink({ href, icon, label }: NavLinkProps & { icon: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center gap-1 text-stone-600 hover:text-tomato-700 transition-colors py-2 px-1 min-h-[44px] min-w-[44px] justify-center rounded-lg"
    >
      {icon}
      <span className="text-xs font-medium">{label}</span>
    </Link>
  )
}
