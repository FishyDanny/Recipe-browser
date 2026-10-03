/**
 * Cumulative "Load More" paging for recipe lists: page 3 shows the first 36
 * recipes, so the URL alone describes what is on screen and a reload or a
 * shared link shows the same list.
 */

export const RECIPES_PAGE_SIZE = 12;

/** The furthest Load More goes, so a crafted `?page=` cannot ask for thousands of rows. */
export const MAX_RECIPE_PAGES = 20;

/** Reads `?page=` as a whole number from 1 to `maxPage`. Anything unreadable is page 1. */
export function parsePageParam(raw: string | string[] | undefined, maxPage = MAX_RECIPE_PAGES): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !/^\d+$/.test(value.trim())) return 1;
  const page = Number.parseInt(value, 10);
  if (page < 1) return 1;
  return Math.min(page, maxPage);
}

/** Rows to ask the database for: everything up to this page, plus one to tell whether there is more. */
export function rowsToFetch(page: number, pageSize = RECIPES_PAGE_SIZE): number {
  return page * pageSize + 1;
}

export interface CumulativePage<T> {
  items: T[];
  hasMore: boolean;
}

/** Cuts a list down to the first `page` pages and says whether anything was left over. */
export function takeCumulativePage<T>(rows: T[], page: number, pageSize = RECIPES_PAGE_SIZE): CumulativePage<T> {
  const shown = page * pageSize;
  return { items: rows.slice(0, shown), hasMore: rows.length > shown };
}

/** The current list's query string with `page` set, keeping search, filter, sort and tag. */
export function pageHref(
  pathname: string,
  params: Record<string, string | undefined>,
  page: number
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (key !== 'page' && value) query.set(key, value);
  }
  if (page > 1) query.set('page', String(page));
  const text = query.toString();
  return text ? `${pathname}?${text}` : pathname;
}
