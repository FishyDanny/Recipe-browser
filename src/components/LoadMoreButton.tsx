'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Loader2 } from 'lucide-react';

interface LoadMoreButtonProps {
  nextPage: number;
}

export function LoadMoreButton({ nextPage }: LoadMoreButtonProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const handleLoadMore = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(nextPage));
    startTransition(() => {
      router.push(`/recipes?${params.toString()}`, { scroll: false });
    });
  };

  return (
    <div className="flex justify-center mt-8 mb-4">
      <button
        onClick={handleLoadMore}
        disabled={isPending}
        type="button"
        className="flex items-center gap-2 px-6 py-3 rounded-full bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition-colors font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isPending ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            <span>Loading...</span>
          </>
        ) : (
          <span>Load More Recipes</span>
        )}
      </button>
    </div>
  );
}
