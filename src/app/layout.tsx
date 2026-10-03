import type { Metadata } from 'next'
import './globals.css'
import Link from 'next/link'
import Image from 'next/image'
import { Home, Search as SearchIcon, PlusCircle, QrCode, Compass, ChefHat } from 'lucide-react'
import { SearchBar } from '@/components/SearchBar'
import { NavUserMenu } from '@/components/NavUserMenu'
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import { ToastProvider } from '@/components/ToastProvider'
import { Footer } from '@/components/Footer'
import { DM_Sans, DM_Serif_Display } from 'next/font/google'

const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-sans' })
const dmSerif = DM_Serif_Display({ weight: '400', subsets: ['latin'], variable: '--font-serif' })

export const metadata: Metadata = {
  title: 'Recipe Browser',
  description: 'Organic recipe sharing community',
  openGraph: {
    title: 'Recipe Browser',
    description: 'Organic recipe sharing community',
    siteName: 'Recipe Browser',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Recipe Browser',
    description: 'Organic recipe sharing community',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${dmSans.variable} ${dmSerif.variable} font-sans antialiased bg-[#FFFCF8] text-[#264653] pb-20 md:pb-0 md:pt-6`}>
        {/* Navigation - Pill Nav Desktop / Bottom Bar Mobile */}
        <div className="hidden md:block fixed top-6 left-0 right-0 z-50 px-4">
          <div className="max-w-6xl mx-auto">
            <div className="bg-white rounded-full shadow-sm border border-[#E76F51]/10 px-6 py-3 flex items-center justify-between">
              {/* Logo */}
              <Link href="/" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#E76F51]/20 flex items-center justify-center text-[#E76F51]">
                  <ChefHat size={18} />
                </div>
                <span className="font-bold text-lg hidden sm:block text-[#264653]">Recipe Browser</span>
              </Link>
              
              {/* Search Bar */}
              <div className="flex-1 max-w-sm mx-8">
                <SearchBar />
              </div>
              
              {/* Desktop Nav Links */}
              <nav className="flex items-center gap-1 md:gap-4 pr-4 border-r border-[#E76F51]/10 mr-4">
                <NavLink href="/" label="Home" />
                <NavLink href="/recipes" label="Explore" />
                <NavLink href="/recipes/create" label="Share" />
              </nav>

              <NavUserMenu />
            </div>
          </div>
        </div>

        {/* Mobile Nav Links (Bottom Bar) */}
        <nav className="fixed bottom-0 left-0 right-0 md:hidden bg-white/90 backdrop-blur-xl border-t border-stone-100 z-50">
          <div className="flex w-full justify-around items-center h-20">
               <NavLink href="/" icon={<Home size={24} />} label="Home" />
               <NavLink href="/recipes" icon={<Compass size={24} />} label="Explore" />
               <div className="relative -top-6">
                 <Link href="/recipes/create" className="bg-emerald-600 text-white p-4 rounded-full shadow-lg flex items-center justify-center hover:bg-emerald-700 transition-colors">
                   <PlusCircle size={28} />
                 </Link>
               </div>
               <NavLink href="/import" icon={<QrCode size={24} />} label="Import" />
               <NavLink href="/profile" icon={<div className="w-6 h-6 bg-stone-200 rounded-full" />} label="Me" />
            </div>
        </nav>

        <ToastProvider>
          <NuqsAdapter>{children}</NuqsAdapter>
        </ToastProvider>
        <Footer />
      </body>
    </html>
  )
}

function NavLink({ href, icon, label }: { href: string, icon?: React.ReactNode, label: string }) {
  return (
    <Link href={href} className={icon 
      ? "flex flex-col md:flex-row items-center gap-1 md:gap-2 text-[#264653]/70 hover:text-[#E76F51] transition-colors group py-2 px-1 min-h-[44px] min-w-[44px] justify-center"
      : "px-4 py-2 rounded-full text-[#264653]/70 hover:bg-black/5 text-sm font-medium transition"
    }>
      {icon && <span className="group-hover:scale-110 transition-transform">{icon}</span>}
      <span className={icon ? "text-[10px] md:text-sm font-medium" : ""}>{label}</span>
    </Link>
  )
}
