import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Trophy,
  ChefHat,
} from 'lucide-react';

import { RecipeCard, type RecipeWithDetails } from '@/components/RecipeCard';
import { getSession } from '@/lib/auth-utils';
import { RecipeService } from '@/services/recipe-service';

// --- Components ---

export default async function HomePage() {
  const session = await getSession();
  const isAuthenticated = !!session;

  const { trending, popular, recent } = await RecipeService.getHomepageData();

  const savedRecipes =
    isAuthenticated && session?.user?.id
      ? await RecipeService.getSavedRecipes(session.user.id)
      : [];

  const showTrending = trending.length > 0;

  return (
    <main className="min-h-screen bg-stone-50">
      {/* Landing Page State (Unauthenticated) */}
      {!isAuthenticated && (
        <section className="bg-[#FFFCF8] pt-16 pb-24 px-4 text-center">
          <div className="container mx-auto max-w-6xl">
            <h1 className="font-serif text-6xl md:text-7xl lg:text-8xl text-[#264653] leading-tight mb-6">
              Cook, Share, <span className="text-[#E76F51]">Connect</span>
            </h1>
            <p className="text-xl text-[#264653]/70 max-w-2xl mx-auto mb-10">
              A warm community of home cooks sharing recipes, stories, and kitchen wisdom. Your next favorite dish is one message away.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
              <Link
                href="/register"
                className="bg-[#E76F51] text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-[#E76F51]/90 transition-all shadow-xl shadow-[#E76F51]/20 flex items-center justify-center"
              >
                Start Sharing
              </Link>
              <Link
                href="/recipes"
                className="bg-white border-2 border-[#E76F51]/20 text-[#264653] px-8 py-4 rounded-full font-bold text-lg hover:border-[#E76F51] transition-all flex items-center justify-center"
              >
                Browse Recipes
              </Link>
            </div>

            {/* Live Banner */}
            <div className="max-w-4xl mx-auto bg-[#2A9D8F] rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between text-left shadow-lg mb-20 transform hover:-translate-y-1 transition duration-300">
              <div className="flex items-center gap-4 mb-4 md:mb-0">
                <div className="relative">
                  <div className="w-16 h-16 rounded-full border-4 border-[#2A9D8F] bg-stone-300 flex items-center justify-center text-[#264653]">
                    <ChefHat size={24} />
                  </div>
                  <span className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-red-500 border-2 border-[#2A9D8F] animate-pulse"></span>
                </div>
                <div className="text-white">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="bg-white/20 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">Live Now</span>
                    <span className="text-sm opacity-90">342 viewing</span>
                  </div>
                  <h3 className="font-serif text-2xl">Sofia is making Souffle Pancakes</h3>
                </div>
              </div>
              <Link href="/register" className="bg-white text-[#2A9D8F] px-6 py-3 rounded-full font-bold hover:bg-white/90 transition shrink-0 w-full md:w-auto text-center">
                Join Kitchen &rarr;
              </Link>
            </div>

            {/* Chef Community Strip */}
            <div className="text-left mb-20 max-w-6xl mx-auto">
              <h2 className="font-serif text-3xl mb-8 flex items-center gap-3">
                <span className="text-3xl">👨‍🍳</span> Trending Chefs
              </h2>
              <div className="flex gap-6 overflow-x-auto pb-8 snap-x snap-mandatory no-scrollbar">
                {[
                  { name: 'Emma Richardson', spec: 'Breakfast Specialist', recipes: 142, followers: '12.3k' },
                  { name: 'Marcus Chen', spec: 'Asian Fusion & Seafood', recipes: 89, followers: '8.7k' },
                  { name: 'Sofia Andersson', spec: 'Healthy & Plant-Based', recipes: 201, followers: '15.1k' },
                  { name: 'David Park', spec: 'Baking & Desserts', recipes: 67, followers: '5.4k' }
                ].map((chef) => (
                  <div key={chef.name} className="snap-start shrink-0 w-64 bg-white rounded-3xl p-6 border border-[#E76F51]/10 shadow-sm text-center">
                    <div className="w-24 h-24 rounded-full mx-auto bg-stone-200 mb-4 ring-4 ring-[#FFFCF8] flex items-center justify-center text-[#264653]">
                      <ChefHat size={32} />
                    </div>
                    <h3 className="font-bold text-lg">{chef.name}</h3>
                    <p className="text-[#264653]/60 text-sm mb-4">{chef.spec}</p>
                    <div className="flex justify-center gap-4 border-t border-[#E76F51]/10 pt-4">
                      <div>
                        <div className="font-bold">{chef.recipes}</div>
                        <div className="text-[10px] text-[#264653]/50 uppercase tracking-wider">Recipes</div>
                      </div>
                      <div>
                        <div className="font-bold">{chef.followers}</div>
                        <div className="text-[10px] text-[#264653]/50 uppercase tracking-wider">Followers</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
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
                      <RecipeCard recipe={recipe as RecipeWithDetails} />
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
            icon={<span className="text-3xl">🔥</span>}
            link="/recipes?sort=trending"
          >
            {trending.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe as RecipeWithDetails}
              />
            ))}
          </Section>
        )}

        {/* Popular Section */}
        <Section
          title="Community Favorites"
          icon={<span className="text-3xl">🌟</span>}
          link="/recipes?sort=popular"
        >
          {popular.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe as RecipeWithDetails}
            />
          ))}
        </Section>

        {/* Recent Section */}
        <Section
          title="Fresh from the Kitchen"
          icon={<span className="text-3xl">💬</span>}
          link="/recipes?sort=recent"
        >
          {recent.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe as RecipeWithDetails} />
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
      <div className="flex justify-between items-end mb-8">
        <h2 className="font-serif text-3xl flex items-center gap-3">
          <span className="text-3xl">
            {icon}
          </span>
          {title}
        </h2>
        <Link
          href={link}
          className="text-[#E76F51] font-bold text-sm flex items-center gap-1 hover:text-[#E76F51]/80 transition-colors uppercase tracking-wider"
        >
          View All &rarr;
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {children}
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
