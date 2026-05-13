import React from 'react';

export function RecipeCardSkeleton() {
  return (
    <div className="block h-full relative">
      <div className="organic-card relative h-full flex flex-col overflow-hidden border border-stone-100/50 animate-pulse">
        <div className="h-56 bg-stone-200 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-stone-200 to-stone-300" />
          <div className="absolute top-3 right-3 flex gap-2">
            <div className="h-6 w-12 bg-stone-300 rounded-full" />
            <div className="h-6 w-12 bg-stone-300 rounded-full" />
          </div>
        </div>

        <div className="p-5 flex-1 flex flex-col bg-white relative">
          <div className="absolute -top-6 left-5">
            <div className="bg-stone-200 w-10 h-10 rounded-xl shadow-sm border border-stone-100" />
          </div>

          <div className="mt-4">
            <div className="h-6 bg-stone-200 rounded-md w-3/4 mb-2" />
            <div className="space-y-2">
              <div className="h-4 bg-stone-100 rounded-md w-full" />
              <div className="h-4 bg-stone-100 rounded-md w-5/6" />
            </div>
          </div>

          <div className="mt-auto pt-4 border-t border-stone-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-stone-200 rounded-full" />
              <div className="h-3 bg-stone-200 rounded-md w-16" />
            </div>
            <div className="flex gap-3">
              <div className="h-3 w-8 bg-stone-200 rounded-md" />
              <div className="h-3 w-8 bg-stone-200 rounded-md" />
              <div className="h-3 w-8 bg-stone-200 rounded-md" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
