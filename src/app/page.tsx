import Link from 'next/link';
import prisma from '@/lib/prisma';
import { RecipeCard } from '@/components/RecipeCard';
import {
  ArrowRight,
  Flame,
  Clock,
  Trophy,
  ChefHat,
  Share2,
  Heart,
} from 'lucide-react';
import { getSession } from '@/lib/auth-utils';

// --- Data Fetching Helpers ---

async function getRecentRecipes() {
  const recipes = await prisma.recipe.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: {
      author: { select: { name: true, image: true } },
      ratings: { select: { value: true } },
      _count: { select: { likes: true, favorites: true, comments: true } },
    },
  });
  return recipes.map((r) => ({
    ...r,
    avgRating: calculateAverage(r.ratings),
  }));
}

async function getPopularRecipes() {
  const recipes = await prisma.recipe.findMany({
    take: 50,
    include: {
      author: { select: { name: true, image: true } },
      ratings: { select: { value: true } },
      _count: { select: { likes: true, favorites: true, comments: true } },
    },
  });

  return recipes
    .map((r) => ({
      ...r,
      score: r._count.favorites * 2 + r._count.likes,
      avgRating: calculateAverage(r.ratings),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}

async function getTrendingRecipes() {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 7); // Last 7 days

  const trendingLikes = await prisma.like.groupBy({
    by: ['recipeId'],
    where: { createdAt: { gte: yesterday } },
    _count: { userId: true },
    orderBy: { _count: { userId: 'desc' } },
    take: 5,
  });

  const recipeIds = trendingLikes.map((t) => t.recipeId);

  if (recipeIds.length === 0) return [];

  const recipes = await prisma.recipe.findMany({
    where: { id: { in: recipeIds } },
    include: {
      author: { select: { name: true, image: true } },
      ratings: { select: { value: true } },
      _count: { select: { likes: true, favorites: true, comments: true } },
    },
  });

  return recipes
    .map((r) => ({
      ...r,
      avgRating: calculateAverage(r.ratings),
    }))
    .sort((a, b) => {
      const scoreA =
        trendingLikes.find((t) => t.recipeId === a.id)?._count.userId || 0;
      const scoreB =
        trendingLikes.find((t) => t.recipeId === b.id)?._count.userId || 0;
      return scoreB - scoreA;
    });
}

function calculateAverage(ratings: { value: number }[]) {
  if (ratings.length === 0) return null;
  const sum = ratings.reduce((a, b) => a + b.value, 0);
  return (sum / ratings.length).toFixed(1);
}

async function getSavedRecipes(userId: string) {
  const favorites = await prisma.favorite.findMany({
    where: { userId },
    include: {
      recipe: {
        include: {
          author: { select: { name: true, image: true } },
          ratings: { select: { value: true } },
          _count: { select: { likes: true, favorites: true, comments: true } },
        },
      },
    },
  });
  return favorites.map((f) => ({
    ...f.recipe,
    avgRating: calculateAverage(f.recipe.ratings),
  }));
}

// --- Components ---

export default async function HomePage() {
  const session = await getSession();
  const isAuthenticated = !!session;

  const [recent, popular, trending] = await Promise.all([
    getRecentRecipes(),
    getPopularRecipes(),
    getTrendingRecipes(),
  ]);

  let savedRecipes: Awaited<ReturnType<typeof getSavedRecipes>> = [];
  if (isAuthenticated && session?.user?.id) {
    savedRecipes = await getSavedRecipes(session.user.id);
  }

  const showTrending = trending.length > 0;

  return (
    <main className="min-h-screen bg-stone-50">
      {/* Landing Page State (Unauthenticated) */}
      {!isAuthenticated && (
        <section className="bg-gradient-to-b from-emerald-900 to-stone-50 pt-24 pb-32 px-4 relative overflow-hidden">
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-400 rounded-full blur-[128px]" />
            <div className="absolute top-1/2 -left-24 w-64 h-64 bg-emerald-600 rounded-full blur-[96px]" />
          </div>

          <div className="container mx-auto max-w-5xl text-center relative z-10">
            <h1 className="text-5xl md:text-7xl font-bold mb-8 tracking-tight leading-tight text-white drop-shadow-sm">
              Cooking Made <br />
              <span className="text-emerald-200">Simple & Social</span>
            </h1>
            <p className="text-xl md:text-2xl text-emerald-100/90 mb-12 max-w-2xl mx-auto font-light leading-relaxed">
              The hassle-free way to share recipes with your friends, family,
              and community. No clutter, just good food.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-24">
              <Link
                href="/register"
                className="bg-white text-emerald-900 px-8 py-4 rounded-full font-bold hover:bg-emerald-50 transition-all shadow-xl hover:shadow-2xl text-lg flex items-center justify-center gap-2"
              >
                Join the Community
              </Link>
              <Link
                href="/recipes"
                className="bg-emerald-800/40 backdrop-blur-md text-white border border-white/20 px-8 py-4 rounded-full font-bold hover:bg-emerald-800/60 transition-all text-lg flex items-center justify-center gap-2"
              >
                Browse Recipes
              </Link>
            </div>

            <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto text-left">
              <FeatureBox
                icon={<Share2 />}
                title="Easy Sharing"
                desc="Import recipes via QR code or link instantly."
              />
              <FeatureBox
                icon={<Heart />}
                title="Save Favorites"
                desc="Curate your personal cookbook with one tap."
              />
              <FeatureBox
                icon={<ChefHat />}
                title="Cook Together"
                desc="Share your culinary stories and inspirations."
              />
            </div>
          </div>
        </section>
      )}

      {/* Dashboard State (Authenticated) */}
      {isAuthenticated && (
        <div className="bg-stone-50 pt-12 pb-16 px-4">
          <div className="container mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
              <div>
                <h1 className="text-4xl font-bold text-stone-800 mb-2">
                  Welcome back, {session.user?.name}
                </h1>
                <p className="text-stone-500 text-lg">
                  Ready to cook something new?
                </p>
              </div>
              <Link
                href="/recipes/create"
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-3 transition-colors shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                <PlusIcon /> New Recipe
              </Link>
            </div>

            <div className="mb-20">
              <h2 className="text-2xl font-bold text-stone-800 mb-6 flex items-center gap-2">
                <Trophy className="text-amber-500" /> Saved Recipes
              </h2>
              {savedRecipes.length > 0 ? (
                <div className="recipe-grid">
                  {savedRecipes.map((recipe) => (
                    <div key={recipe.id} className="h-full">
                      <RecipeCard recipe={recipe as any} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-20 bg-white border border-stone-200 rounded-3xl shadow-sm">
                  <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-6 text-stone-400">
                    <ChefHat size={32} />
                  </div>
                  <p className="text-xl text-stone-600 font-bold mb-2">
                    Your cookbook is empty
                  </p>
                  <p className="text-stone-400 mb-8 max-w-sm mx-auto">
                    Save recipes you love to build your personal collection.
                  </p>
                  <Link
                    href="/recipes"
                    className="inline-flex items-center gap-2 text-emerald-600 font-bold hover:text-emerald-700 hover:underline text-lg"
                  >
                    Browse Community Recipes <ArrowRight size={20} />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Discovery Sections (Visible to All) */}
      <div className="container mx-auto px-4 space-y-24 pb-20">
        {/* Trending Section */}
        {showTrending && (
          <Section
            title="Trending Now"
            icon={<Flame className="text-orange-500" />}
            link="/recipes?sort=trending"
          >
            {trending.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </Section>
        )}

        {/* Popular Section */}
        <Section
          title="Community Favorites"
          icon={<Trophy className="text-amber-500" />}
          link="/recipes?sort=popular"
        >
          {popular.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </Section>

        {/* Recent Section */}
        <Section
          title="Fresh from the Kitchen"
          icon={<Clock className="text-emerald-500" />}
          link="/recipes?sort=recent"
        >
          {recent.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </Section>
      </div>
    </main>
  );
}

function FeatureBox({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="bg-emerald-950/40 backdrop-blur-md p-8 rounded-3xl border border-white/10 hover:bg-emerald-950/50 transition-colors shadow-lg">
      <div className="text-emerald-300 mb-6 scale-125 origin-left drop-shadow-sm">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-white mb-3 drop-shadow-md">
        {title}
      </h3>
      <p className="text-emerald-50/80 leading-relaxed font-medium drop-shadow-sm">
        {desc}
      </p>
    </div>
  );
}

function Section({
  title,
  icon,
  link,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  link: string;
  children: React.ReactNode;
}) {
  if (React.Children.count(children) === 0) return null;

  return (
    <div>
      <div className="flex justify-between items-end mb-8 border-b border-stone-200 pb-6">
        <h2 className="text-3xl font-bold text-stone-800 flex items-center gap-4">
          <span className="p-3 bg-white shadow-sm border border-stone-100 rounded-2xl text-stone-600">
            {icon}
          </span>
          {title}
        </h2>
        <Link
          href={link}
          className="text-emerald-700 font-bold text-base flex items-center gap-2 hover:text-emerald-800 btn-bounce bg-emerald-50 px-4 py-2 rounded-lg transition-colors"
        >
          View All <ArrowRight size={18} />
        </Link>
      </div>

      {/* Horizontal Scroll Container */}
      <div className="flex overflow-x-auto gap-6 pb-8 -mx-4 px-4 no-scrollbar snap-x snap-mandatory items-stretch">
        {React.Children.map(children, (child) => (
          <div className="min-w-[280px] md:min-w-[320px] snap-center h-full">
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  );
}

import React from 'react';
