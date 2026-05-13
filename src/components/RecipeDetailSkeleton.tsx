import React from 'react';

export function RecipeDetailSkeleton() {
  return (
    <div className="container mx-auto px-4 py-12 space-y-8 animate-pulse">
      <div className="flex flex-col md:flex-row gap-8">
        <div className="w-full md:w-1/2 aspect-video bg-stone-200 rounded-3xl" />
        <div className="w-full md:w-1/2 space-y-4">
          <div className="h-10 w-3/4 bg-stone-200 rounded-md" />
          <div className="h-6 w-1/2 bg-stone-100 rounded-md" />
          <div className="flex gap-2 mt-4">
            <div className="h-8 w-20 bg-stone-200 rounded-full" />
            <div className="h-8 w-20 bg-stone-200 rounded-full" />
            <div className="h-8 w-20 bg-stone-200 rounded-full" />
          </div>
          <div className="h-12 w-full bg-emerald-100 rounded-2xl mt-6" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-8">
          <div className="space-y-3">
            <div className="h-8 w-1/3 bg-stone-200 rounded-md" />
            <div className="space-y-2">
              <div className="h-4 w-full bg-stone-100 rounded-md" />
              <div className="h-4 w-full bg-stone-100 rounded-md" />
              <div className="h-4 w-2/3 bg-stone-100 rounded-md" />
            </div>
          </div>
          <div className="space-y-4">
            <div className="h-8 w-1/4 bg-stone-200 rounded-md" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="h-4 w-4 bg-stone-200 rounded-full" />
                  <div className="h-4 w-full bg-stone-100 rounded-md" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="space-y-6">
          <div className="h-40 w-full bg-stone-200 rounded-3xl p-6 space-y-4">
            <div className="h-6 w-1/2 bg-stone-300 rounded-md" />
            <div className="h-4 w-full bg-stone-300 rounded-md" />
          </div>
          <div className="h-32 w-full bg-stone-100 rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
