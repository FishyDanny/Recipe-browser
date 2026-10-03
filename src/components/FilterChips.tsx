'use client';

import { parseAsString, useQueryStates } from 'nuqs';
import { Tag } from 'lucide-react';

interface FilterChipsProps {
  tags: string[];
  activeTag: string | null;
}

const chipParams = {
  tag: parseAsString,
  page: parseAsString,
};

export function FilterChips({ tags, activeTag }: FilterChipsProps) {
  // `shallow: false` makes the server render the new list; a shallow update
  // only changed the URL and left the old cards on screen.
  const [, setParams] = useQueryStates(chipParams, { shallow: false });

  // A new tag starts again from the first page of results.
  const chooseTag = (tag: string | null) => setParams({ tag, page: null });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => chooseTag(null)}
        aria-pressed={activeTag === null}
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
          type="button"
          key={tag}
          onClick={() => chooseTag(activeTag === tag ? null : tag)}
          aria-pressed={activeTag === tag}
          className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1 transition-all ${
            activeTag === tag
              ? 'bg-emerald-100 text-emerald-800 shadow-sm'
              : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
          }`}
        >
          <Tag size={12} aria-hidden="true" />
          {tag}
        </button>
      ))}
    </div>
  );
}
