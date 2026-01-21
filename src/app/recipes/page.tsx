import prisma from '@/lib/prisma';
import Link from 'next/link';
import { Plus, User, Globe, Sparkles } from 'lucide-react';
import { RecipeCard } from '@/components/RecipeCard';
import { getSession } from '@/lib/auth-utils';

interface SearchParams {
  search?: string;
  filter?: 'community' | 'own' | 'saved';
}

interface PageProps {
  searchParams: Promise<SearchParams>;
}

async function getRecipes(search?: string, filter?: string, userId?: string) {
  let where: any = {};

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

  const recipes = await prisma.recipe.findMany({
    where,
    orderBy: { createdAt: 'desc' },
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
  const { search, filter } = await searchParams;
  const session = await getSession();
  const recipes = await getRecipes(search, filter, session?.user?.id);
  const currentFilter = filter || 'community';

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <h1 className="text-3xl font-bold text-stone-800">
          {search ? `Results for "${search}"` : 'Explore Recipes'}
        </h1>

        <div className="flex items-center gap-2">
          <a
            href="/api/recipes/random"
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-purple-100 text-purple-700 hover:bg-purple-200 transition-colors font-medium text-sm"
            title="Surprise Me!"
          >
            <Sparkles size={16} />
            <span className="hidden sm:inline">Surprise Me</span>
          </a>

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
                href={`/recipes?filter=saved${search ? `&search=${encodeURIComponent(search)}` : ''}`}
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

      <div className="recipe-grid">
        {recipes.map((recipe) => (
          <div key={recipe.id} className="h-full">
            <RecipeCard recipe={recipe as any} />
          </div>
        ))}
      </div>

      {recipes.length === 0 && (
        <div className="text-center py-20 bg-stone-50 rounded-3xl border border-stone-100">
          <p className="text-stone-500 text-lg">No recipes found.</p>
          {filter === 'own' && (
            <p className="text-stone-400 text-sm mt-2">
              You haven't shared any recipes yet.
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
