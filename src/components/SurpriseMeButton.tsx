'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Sparkles } from 'lucide-react';

export function SurpriseMeButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSurpriseMe = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/recipes/random', {
        headers: { Accept: 'application/json' },
      });
      const data = await response.json();

      if (!response.ok || !data.slug) {
        throw new Error(data.error || 'Failed to get random recipe');
      }

      router.push(`/recipes/${data.slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleSurpriseMe}
        disabled={loading}
        aria-busy={loading}
        className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition-colors font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        title="Surprise Me!"
        type="button"
      >
        {loading ? (
          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
        ) : (
          <Sparkles size={16} aria-hidden="true" />
        )}
        <span>Surprise Me</span>
      </button>
      {error && (
        <span className="text-red-600 text-xs">{error}</span>
      )}
    </div>
  );
}