import React from 'react';
import { RecipeCardSkeleton } from '@/components/RecipeCardSkeleton';

export function PageSkeleton() {
  return (
    <div className="min-h-screen bg-stone-50 pt-12 pb-16 px-4">
      <div className="container mx-auto">
        <div className="flex flex-col items-center text-center mb-24 py-12">
          <div className="h-12 w-3/4 bg-stone-200 rounded-md mb-4 animate-pulse" />
          <div className="h-6 w-1/2 bg-stone-100 rounded-md mb-12 animate-pulse" />
          <div className="flex gap-4">
            <div className="h-12 w-40 bg-stone-200 rounded-full animate-pulse" />
            <div className="h-12 w-40 bg-stone-200 rounded-full animate-pulse" />
          </div>
        </div>

        <div className="mb-20">
          <div className="flex items-center gap-4 mb-6 h-10 w-64 bg-stone-200 rounded-md animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <RecipeCardSkeleton key={i} />
            ))}
          </div>
        </div>

        <div className="space-y-24">
          {[...Array(3)].map((_, sectionIdx) => (
            <div key={sectionIdx}>
              <div className="flex justify-between items-end mb-8 border-b border-stone-200 pb-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 bg-stone-200 rounded-2xl animate-pulse" />
                  <div className="h-8 w-48 bg-stone-200 rounded-md animate-pulse" />
                </div>
                <div className="h-10 w-24 bg-stone-100 rounded-lg animate-pulse" />
              </div>
              <div className="flex overflow-x-auto gap-6 pb-8 no-scrollbar">
                {[...Array(5)].map((_, cardIdx) => (
                  <div key={cardIdx} className="min-w-[280px] md:min-w-[320px]">
                    <RecipeCardSkeleton />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
