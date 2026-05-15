import prisma from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import Link from 'next/link';
import type { Metadata } from 'next';
import { RecipeService } from '@/services/recipe-service';
import { Globe, User, Plus, TrendingUp, Trophy } from 'lucide-react';
import { SurpriseMeButton } from '@/components/SurpriseMeButton';
import { RecipeCard, RecipeWithDetails } from '@/components/RecipeCard';
import { FilterChips } from '@/components/FilterChips';
import { getSession } from '@/lib/auth-utils';

export const metadata: Metadata = {
  title: 'Explore Recipes - Recipe Browser',
  description: 'Discover and browse recipes from the community. Filter by cuisine, dietary needs, or cooking time.',
  openGraph: {
    title: 'Explore Recipes - Recipe Browser',
    description: 'Discover and browse recipes from the community. Filter by cuisine, dietary needs, or cooking time.',
  },
};

interface SearchParams {
  search?: string;
  filter?: 'community' | 'own' | 'saved';
  sort?: 'recent' | 'popular' | 'trending';
  tag?: string;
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

async function getRecipes(
  search?: string,
  filter?: string,
  sort?: string,
  userId?: string,
  tag?: string
) {
  if (sort === 'trending' && !tag) {
    const trending = await RecipeService.getTrendingRecipes(50);
    const ratingMap = await getAverageRatingMap(trending.map((r) => r.id));
    if (search) {
      const lowerSearch = search.toLowerCase();
      return trending
        .filter(
          (r) =>
            r.title.toLowerCase().includes(lowerSearch) ||
            r.description.toLowerCase().includes(lowerSearch)
        )
        .map((r) => ({
          ...r,
          avgRating: ratingMap.get(r.id) ?? null,
        }));
    }
    return trending.map((r) => ({
      ...r,
      avgRating: ratingMap.get(r.id) ?? null,
    }));
  }

  if (sort === 'popular' && !tag) {
    const popular = await RecipeService.getPopularRecipes(50);
    const ratingMap = await getAverageRatingMap(popular.map((r) => r.id));
    return popular.map((r) => ({
      ...r,
      avgRating: ratingMap.get(r.id) ?? null,
    }));
  }

  // Existing logic...
  const where: Prisma.RecipeWhereInput = {};

  if (search) {
    where.OR = [
      { title: { contains: search } },
      { description: { contains: search } },
      { tags: { some: { name: { contains: search } } } },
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

  // Handle other sort orders if needed, defaulting to recent
  const orderBy: Prisma.RecipeOrderByWithRelationInput = { createdAt: 'desc' };
  const recipes = await prisma.recipe.findMany({
    where,
    orderBy,
    include: {
      author: { select: { name: true, image: true } },
      tags: true,
      ratings: { select: { value: true } },
      _count: { select: { likes: true, favorites: true, comments: true } }, // Added comments count
    },
  });

  return recipes.map((r) => {
    const ratings = r.ratings.map((c) => c.value);
    const avgRating =
      ratings.length > 0
        ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)
        : null;
    return { ...r, avgRating };
  });
}

export default async function RecipesPage({ searchParams }: PageProps) {
  const { search, filter, sort, tag } = await searchParams;
  const session = await getSession();
  const recipes = await getRecipes(search, filter, sort, session?.user?.id, tag);
  const tags = await RecipeService.getTags();
  const currentFilter = filter || 'community';
  const currentSort = sort || 'recent';

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
        <h1 className="text-3xl font-bold text-stone-800">
          {search ? `Results for "${search}"` : 'Explore Recipes'}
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
              <Globe size={14} /> Recent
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
                  <Globe size={16} /> Saved
                </Link>
              </div>
            )}

            <Link
              href="/recipes/create"
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-full flex items-center gap-2 transition-colors btn-bounce shadow-md ml-2"
            >
              <Plus size={20} />
              <span className="hidden sm:inline font-bold">Share</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="mb-6">
        <FilterChips tags={tags} activeTag={tag ?? null} />
      </div>

      <div className="recipe-grid">
        {recipes.map((recipe) => (
          <div key={recipe.id} className="h-full">
            <RecipeCard recipe={recipe as RecipeWithDetails} />
          </div>
        ))}
      </div>

      {recipes.length === 0 && (
        <div className="text-center py-20 bg-stone-50 rounded-3xl border border-stone-100">
          <p className="text-stone-500 text-lg">No recipes found.</p>
          {filter === 'own' && (
            <p className="text-stone-400 text-sm mt-2">
              You haven&apos;t shared any recipes yet.
            </p>
          )}
          {search && (
            <Link
              href="/recipes"
              className="text-emerald-600 font-bold hover:underline mt-2 inline-block"
            >
              Clear Search
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
