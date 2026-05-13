'use client';

import { useQueryState } from 'nuqs';
import { Tag } from 'lucide-react';

interface FilterChipsProps {
  tags: string[];
  activeTag: string | null;
}

export function FilterChips({ tags, activeTag }: FilterChipsProps) {
  const [, setTag] = useQueryState('tag');

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        onClick={() => setTag(null)}
        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
          activeTag === null
            ? 'bg-emerald-100 text-emerald-800 shadow-sm'
            : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
        }`}
      >
        All
      </button>
      {tags.map((tag) => (
        <button
          key={tag}
          onClick={() => setTag(activeTag === tag ? null : tag)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1 transition-all ${
            activeTag === tag
              ? 'bg-emerald-100 text-emerald-800 shadow-sm'
              : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
          }`}
        >
          <Tag size={12} />
          {tag}
        </button>
      ))}
    </div>
  );
}