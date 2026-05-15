'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Loader2 } from 'lucide-react';

export function SearchBar() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    const trimmedQuery = query.trim();
    // Check if it looks like an 8-char import code (alphanumeric)
    const isPotentialCode = /^[A-Za-z0-9]{8}$/.test(trimmedQuery);

    if (isPotentialCode) {
      setIsLoading(true);
      try {
        // Try to resolve as import code first
        const res = await fetch(`/api/import/${trimmedQuery}`);
        if (res.ok) {
          const data = await res.json();
          router.push(`/recipes/${data.slug}`);
          return;
        }
      } catch {
        // Ignore error and fall back to search
      } finally {
        setIsLoading(false);
      }
    }

    router.push(`/recipes?search=${encodeURIComponent(trimmedQuery)}`);
  };

  return (
    <form onSubmit={handleSearch} className="relative w-full max-w-md">
      <input
        type="text"
        placeholder="Search recipes or enter code..."
        className="w-full pl-10 pr-10 py-2 rounded-full border border-stone-200 bg-stone-50 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        disabled={isLoading}
      />
      <Search
        size={18}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
      />
      {isLoading && (
        <Loader2
          size={18}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500 animate-spin"
        />
      )}
    </form>
  );
}
