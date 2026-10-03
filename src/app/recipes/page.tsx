import prisma from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import Link from 'next/link';
import type { Metadata } from 'next';
import { RecipeService } from '@/services/recipe-service';
import { Globe, User, Plus, TrendingUp, Trophy } from 'lucide-react';
import { SurpriseMeButton } from '@/components/SurpriseMeButton';
import { LoadMoreButton } from '@/components/LoadMoreButton';
import { RecipeCard, RecipeWithDetails } from '@/components/RecipeCard';
import { FilterChips } from '@/components/FilterChips';
import { getSession } from '@/lib/auth-utils';
import {
  MAX_RECIPE_PAGES,
  RECIPES_PAGE_SIZE,
  pageHref,
  parsePageParam,
  rowsToFetch,
  takeCumulativePage,
} from '@/lib/pagination';

export const metadata: Metadata = {
  title: 'Explore recipes',
  description: 'Browse family recipes shared by home cooks. Filter by tag, or find a US recipe to cook the Aussie way.',
};

interface SearchParams {
  search?: string;
  filter?: 'community' | 'own' | 'saved';
  sort?: 'recent' | 'popular' | 'trending';
  tag?: string;
  page?: string;
}

interface RecipeListResult {
  recipes: RecipeWithDetails[];
  hasMore: boolean;
}

interface PageProps {
  searchParams: Promise<SearchParams>;
}

async function getAverageRatingMap(
  recipeIds: string[]
): Promise<Map<string, string | null>> {
  if (recipeIds.length === 0) {
    return new Map<string, string | null>();
  }

  const groupedRatings = await prisma.rating.groupBy({
    by: ['recipeId'],
    where: { recipeId: { in: recipeIds } },
    _avg: { value: true },
  });

  return new Map(
    groupedRatings.map((rating) => [
      rating.recipeId,
      rating._avg.value === null ? null : rating._avg.value.toFixed(1),
    ])
  );
}

// Trending and popular are ranked in memory, so they read at least this many rows.
const RANKED_MINIMUM = 50;

async function getRecipes(
  search?: string,
  filter?: string,
  sort?: string,
  userId?: string,
  tag?: string,
  page = 1
): Promise<RecipeListResult> {
  const take = rowsToFetch(page);

  if (sort === 'trending' && !tag) {
    const trending = await RecipeService.getTrendingRecipes(Math.max(RANKED_MINIMUM, take));
    const lowerSearch = search?.toLowerCase();
    const matching = lowerSearch
      ? trending.filter(
          (r) =>
            r.title.toLowerCase().includes(lowerSearch) ||
            r.description.toLowerCase().includes(lowerSearch)
        )
      : trending;
    const { items, hasMore } = takeCumulativePage(matching, page);
    const ratingMap = await getAverageRatingMap(items.map((r) => r.id));
    return {
      recipes: items.map((r) => ({ ...r, avgRating: ratingMap.get(r.id) ?? null })),
      hasMore,
    };
  }

  if (sort === 'popular' && !tag) {
    const popular = await RecipeService.getPopularRecipes(Math.max(RANKED_MINIMUM, take));
    const { items, hasMore } = takeCumulativePage(popular, page);
    const ratingMap = await getAverageRatingMap(items.map((r) => r.id));
    return {
      recipes: items.map((r) => ({ ...r, avgRating: ratingMap.get(r.id) ?? null })),
      hasMore,
    };
  }

  const where: Prisma.RecipeWhereInput = {};

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { tags: { some: { name: { contains: search, mode: 'insensitive' } } } },
    ];
  }

  if (userId) {
    if (filter === 'own') {
      where.authorId = userId;
    } else if (filter === 'saved') {
      where.favorites = {
        some: { userId: userId },
      };
    }
  }

  if (tag) {
    where.tags = { some: { name: tag } };
  }

  // Newest first; the id breaks ties so pages never skip or repeat a recipe.
  const orderBy: Prisma.RecipeOrderByWithRelationInput[] = [{ createdAt: 'desc' }, { id: 'desc' }];
  const rows = await prisma.recipe.findMany({
    where,
    orderBy,
    take,
    include: {
      author: { select: { name: true, image: true } },
      ratings: { select: { value: true } },
      _count: { select: { likes: true, favorites: true, comments: true } },
    },
  });

  const { items, hasMore } = takeCumulativePage(rows, page);
  const recipes = items.map(({ ratings, ...r }) => {
    const values = ratings.map((c) => c.value);
    const avgRating =
      values.length > 0
        ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1)
        : null;
    return { ...r, avgRating };
  });

  return { recipes, hasMore };
}

export default async function RecipesPage({ searchParams }: PageProps) {
  const { search, filter, sort, tag, page: pageParam } = await searchParams;
  const page = parsePageParam(pageParam);
  const session = await getSession();
  const { recipes, hasMore } = await getRecipes(search, filter, sort, session?.user?.id, tag, page);
  const canLoadMore = hasMore && page < MAX_RECIPE_PAGES;
  const tags = await RecipeService.getTags();
  const currentFilter = filter || 'community';
  const currentSort = sort || 'recent';

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
        <h1 className="text-3xl font-bold text-stone-800">
          {search ? `Results for "${search}"` : 'Explore recipes'}
        </h1>

        <div className="flex flex-col gap-4 w-full md:w-auto">
          <div className="flex items-center gap-2 self-end">
            <Link
              href={`/recipes?sort=recent${search ? `&search=${encodeURIComponent(search)}` : ''}${filter ? `&filter=${filter}` : ''}`}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                currentSort === 'recent'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'text-stone-500 hover:bg-stone-100'
              }`}
            >
              <Globe size={14} aria-hidden="true" /> Recent
            </Link>
            <Link
              href={`/recipes?sort=popular${search ? `&search=${encodeURIComponent(search)}` : ''}${filter ? `&filter=${filter}` : ''}`}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                currentSort === 'popular'
                  ? 'bg-amber-100 text-amber-800'
                  : 'text-stone-500 hover:bg-stone-100'
              }`}
            >
              <Trophy size={14} /> Popular
            </Link>
            <Link
              href={`/recipes?sort=trending${search ? `&search=${encodeURIComponent(search)}` : ''}${filter ? `&filter=${filter}` : ''}`}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                currentSort === 'trending'
                  ? 'bg-orange-100 text-orange-800'
                  : 'text-stone-500 hover:bg-stone-100'
              }`}
            >
              <TrendingUp size={14} /> Trending
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <SurpriseMeButton />

            {/* Toggle Filter */}
            {session && (
              <div className="bg-stone-100 p-1 rounded-full flex">
                <Link
                  href={`/recipes?filter=community${search ? `&search=${encodeURIComponent(search)}` : ''}`}
                  className={`px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 transition-all ${
                    currentFilter === 'community'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-stone-500 hover:text-stone-700'
                  }`}
                >
                  <Globe size={16} /> Community
                </Link>
                <Link
                  href={`/recipes?filter=own${search ? `&search=${encodeURIComponent(search)}` : ''}`}
                  className={`px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 transition-all ${
                    currentFilter === 'own'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-stone-500 hover:text-stone-700'
                  }`}
                >
                  <User size={16} /> My Recipes
                </Link>
                <Link
                  href={`/recipes?filter=saved${search ? `&search=${encodeURIComponent(search)}` : ''}${sort ? `&sort=${sort}` : ''}`}
                  className={`px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 transition-all ${
                    currentFilter === 'saved'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-stone-500 hover:text-stone-700'
                  }`}
                >
                  <Globe size={16} aria-hidden="true" /> Saved
                </Link>
              </div>
            )}

            <Link
              href="/recipes/create"
              aria-label="Share a recipe"
              className="bg-tomato-600 hover:bg-tomato-700 text-white px-4 py-2.5 rounded-full flex items-center gap-2 transition-colors btn-bounce shadow-md ml-2"
            >
              <Plus size={20} aria-hidden="true" />
              <span className="hidden sm:inline font-bold">Share</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="mb-6">
        <FilterChips tags={tags} activeTag={tag ?? null} />
      </div>

      <div className="recipe-grid">
        {recipes.map((recipe, index) => (
          <div key={recipe.id} className="h-full">
            <RecipeCard recipe={recipe} priority={index < 4} />
          </div>
        ))}
      </div>

      {recipes.length > 0 && (
        <div className="mt-10 mb-4 flex flex-col items-center gap-3 text-center">
          {/* Announced when Load More adds cards, since focus stays on the button. */}
          <p className="text-sm text-stone-600" aria-live="polite">
            Showing {recipes.length} {recipes.length === 1 ? 'recipe' : 'recipes'}
          </p>
          {canLoadMore && (
            <LoadMoreButton href={pageHref('/recipes', { search, filter, sort, tag }, page + 1)} />
          )}
          {hasMore && !canLoadMore && (
            <p className="text-sm text-stone-600 max-w-md">
              That&apos;s the first {MAX_RECIPE_PAGES * RECIPES_PAGE_SIZE}. Search or pick a tag to find the rest.
            </p>
          )}
        </div>
      )}

      {recipes.length === 0 && (
        <div className="text-center py-20 bg-stone-50 rounded-3xl border border-stone-100">
          <p className="text-stone-700 text-lg">No recipes match that yet.</p>
          {filter === 'own' && (
            <p className="text-stone-600 text-sm mt-2">
              You haven&apos;t shared any recipes yet.
            </p>
          )}
          {search && (
            <Link
              href="/recipes"
              className="text-tomato-700 font-bold hover:underline mt-2 inline-block"
            >
              Clear search
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
