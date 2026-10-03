'use client';

import Link, { useLinkStatus } from 'next/link';
import { Loader2 } from 'lucide-react';

interface LoadMoreButtonProps {
  /** The current list's URL with the next page number, built on the server. */
  href: string;
}

function LoadMoreLabel() {
  const { pending } = useLinkStatus();
  return pending ? (
    <>
      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
      <span>Loading…</span>
    </>
  ) : (
    <span>Load more recipes</span>
  );
}

/**
 * "Load More" for recipe lists. It is a real link to the next cumulative
 * page, so it works before the JavaScript loads and the URL can be shared;
 * `scroll={false}` keeps the reader where they were.
 */
export function LoadMoreButton({ href }: LoadMoreButtonProps) {
  return (
    <Link
      href={href}
      scroll={false}
      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-full bg-white border-2 border-tomato-600 text-tomato-700 font-semibold text-sm hover:bg-tomato-50 transition-colors"
    >
      <LoadMoreLabel />
    </Link>
  );
}
