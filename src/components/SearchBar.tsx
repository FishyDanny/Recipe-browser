'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'

export function SearchBar() {
  const router = useRouter()
  const [query, setQuery] = useState('')

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      router.push(`/recipes?search=${encodeURIComponent(query)}`)
    }
  }

  return (
    <form onSubmit={handleSearch} className="relative w-full max-w-md">
      <input
        type="text"
        placeholder="Search recipes, tags..."
        className="w-full pl-10 pr-4 py-2 rounded-full border border-stone-200 bg-stone-50 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
    </form>
  )
}
