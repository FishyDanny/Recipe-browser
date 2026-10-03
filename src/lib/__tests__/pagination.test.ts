import {
  MAX_RECIPE_PAGES,
  RECIPES_PAGE_SIZE,
  pageHref,
  parsePageParam,
  rowsToFetch,
  takeCumulativePage,
} from '../pagination';

describe('parsePageParam', () => {
  it('reads whole page numbers', () => {
    expect(parsePageParam('3')).toBe(3);
    expect(parsePageParam(['2', '9'])).toBe(2);
  });

  it('falls back to page 1 for missing or unreadable values', () => {
    for (const raw of [undefined, '', '0', '-2', 'abc', '1.5', '2e3', ' ']) {
      expect(parsePageParam(raw)).toBe(1);
    }
  });

  it('caps the page so a crafted URL cannot ask for thousands of rows', () => {
    expect(parsePageParam('999999')).toBe(MAX_RECIPE_PAGES);
    expect(parsePageParam('7', 5)).toBe(5);
  });
});

describe('cumulative pages', () => {
  const rows = Array.from({ length: 30 }, (_, i) => i);

  it('fetches one row past the page to know whether there is more', () => {
    expect(rowsToFetch(1)).toBe(RECIPES_PAGE_SIZE + 1);
    expect(rowsToFetch(2, 10)).toBe(21);
  });

  it('shows everything up to the current page', () => {
    expect(takeCumulativePage(rows, 1)).toEqual({ items: rows.slice(0, 12), hasMore: true });
    expect(takeCumulativePage(rows, 2).items).toHaveLength(24);
    expect(takeCumulativePage(rows, 3)).toEqual({ items: rows, hasMore: false });
  });

  it('has no more when the list ends exactly on a page', () => {
    expect(takeCumulativePage(rows.slice(0, 24), 2)).toEqual({ items: rows.slice(0, 24), hasMore: false });
  });
});

describe('pageHref', () => {
  it('keeps the current search, filter, sort and tag', () => {
    expect(pageHref('/recipes', { search: 'lamb shanks', sort: 'popular', tag: 'dinner', filter: undefined }, 2)).toBe(
      '/recipes?search=lamb+shanks&sort=popular&tag=dinner&page=2'
    );
  });

  it('replaces an existing page and drops it for page 1', () => {
    expect(pageHref('/recipes', { page: '4', tag: 'soup' }, 5)).toBe('/recipes?tag=soup&page=5');
    expect(pageHref('/recipes', { page: '4' }, 1)).toBe('/recipes');
  });
});
