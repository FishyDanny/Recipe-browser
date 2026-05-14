import type { Metadata } from 'next'
import './globals.css'
import Link from 'next/link'
import { Home, Search as SearchIcon, PlusCircle, QrCode } from 'lucide-react'
import { SearchBar } from '@/components/SearchBar'
import { NavUserMenu } from '@/components/NavUserMenu'
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import { ToastProvider } from '@/components/ToastProvider'

export const metadata: Metadata = {
  title: 'Recipe Browser',
  description: 'Organic recipe sharing community',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="antialiased pb-20 md:pb-0 md:pt-20">
        {/* Navigation - Mobile Bottom Bar / Desktop Top Bar */}
        <nav className="fixed bottom-0 left-0 right-0 md:top-0 md:bottom-auto bg-white/90 backdrop-blur-xl border-t md:border-t-0 md:border-b border-stone-100 z-50">
          <div className="container mx-auto px-6 h-20 flex items-center justify-between">
            {/* Logo */}
            <Link href="/" className="hidden md:flex items-center gap-3 text-emerald-800 font-bold text-xl hover:opacity-80 transition-opacity">
              <img src="/pestle-mortar-logo.png" alt="Logo" className="w-10 h-10 object-contain rounded-xl shadow-sm flex-shrink-0" />
              <span className="tracking-tight">Recipe Browser</span>
            </Link>
            
            {/* Search Bar */}
            <div className="hidden md:block flex-1 max-w-lg mx-12">
              <SearchBar />
            </div>
            
            {/* Desktop Nav Links */}
            <div className="hidden md:flex items-center gap-8">
              <div className="flex gap-6 items-center border-r border-stone-200 pr-8">
                <NavLink href="/" icon={<Home size={20} />} label="Home" />
                <NavLink href="/recipes" icon={<SearchIcon size={20} />} label="Explore" />
                <NavLink href="/recipes/create" icon={<PlusCircle size={20} />} label="Share" />
                <NavLink href="/import" icon={<QrCode size={20} />} label="Import" />
              </div>

              <NavUserMenu />
            </div>

            {/* Mobile Nav Links (Bottom Bar) */}
            <div className="flex md:hidden w-full justify-around items-center h-full">
               <NavLink href="/" icon={<Home size={24} />} label="Home" />
               <NavLink href="/recipes" icon={<SearchIcon size={24} />} label="Explore" />
               <div className="relative -top-6">
                 <Link href="/recipes/create" className="bg-emerald-600 text-white p-4 rounded-full shadow-lg flex items-center justify-center hover:bg-emerald-700 transition-colors">
                   <PlusCircle size={28} />
                 </Link>
               </div>
               <NavLink href="/import" icon={<QrCode size={24} />} label="Import" />
               <NavLink href="/recipes" icon={<SearchIcon size={22} />} label="Search" />
               <NavLink href="/profile" icon={<div className="w-6 h-6 bg-stone-200 rounded-full" />} label="Me" />
            </div>
          </div>
        </nav>

        <ToastProvider>
          <NuqsAdapter>{children}</NuqsAdapter>
        </ToastProvider>
      </body>
    </html>
  )
}

function NavLink({ href, icon, label }: { href: string, icon: React.ReactNode, label: string }) {
  return (
    <Link href={href} className="flex flex-col md:flex-row items-center gap-1 md:gap-2 text-stone-400 hover:text-emerald-600 transition-colors group py-2 px-1 min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 justify-center">
      <span className="group-hover:scale-110 transition-transform">{icon}</span>
      <span className="text-[10px] md:text-sm font-medium">{label}</span>
    </Link>
  )
}
