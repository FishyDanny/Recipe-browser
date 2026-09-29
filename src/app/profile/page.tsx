import Link from 'next/link';
import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { redirect } from 'next/navigation';
import { RecipeCard, RecipeWithDetails } from '@/components/RecipeCard';
import { FamilyPlanCard } from '@/components/FamilyPlanCard';
import { planForSubscription } from '@/lib/plans';
import { ProfileHeader } from '@/components/ProfileHeader';
import { SignOutButton } from '@/components/SignOutButton';

async function getUserData(userId: string) {
  return await prisma.user.findUnique({
    where: { id: userId },
    include: {
      _count: {
        select: { recipes: true, followedBy: true, following: true },
      },
    },
  });
}

async function getUserRecipes(userId: string) {
  return await prisma.recipe.findMany({
    where: { authorId: userId },
    orderBy: { createdAt: 'desc' },
    include: {
      author: { select: { name: true, image: true } },
      tags: true,
      ratings: { select: { value: true } },
      _count: { select: { likes: true, favorites: true, comments: true } },
    },
  });
}

async function getSavedRecipes(userId: string) {
  const favorites = await prisma.favorite.findMany({
    where: { userId },
    include: {
      recipe: {
        include: {
          author: { select: { name: true, image: true } },
          tags: true,
          ratings: { select: { value: true } },
          _count: { select: { likes: true, favorites: true, comments: true } },
        },
      },
    },
  });
  return favorites.map((f) => f.recipe);
}

function calculateAverage(ratings: { value: number }[]) {
  if (ratings.length === 0) return null;
  const sum = ratings.reduce((a, b) => a + b.value, 0);
  return (sum / ratings.length).toFixed(1);
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect('/login');

  const { tab } = await searchParams;
  const activeTab = tab === 'saved' ? 'saved' : 'recipes';

  const [userData, createdRecipes, savedRecipes] = await Promise.all([
    getUserData(session.user.id),
    getUserRecipes(session.user.id),
    getSavedRecipes(session.user.id),
  ]);

  if (!userData) redirect('/');

  const recipesToDisplay =
    activeTab === 'saved' ? savedRecipes : createdRecipes;

  const displayRecipes = recipesToDisplay.map((r) => ({
    ...r,
    avgRating: calculateAverage(r.ratings),
  }));

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-end mb-4">
        <SignOutButton />
      </div>

      <ProfileHeader
        user={{
          ...userData,
          xp: userData.xp, // Pass XP
          _count: {
            recipes: userData._count.recipes,
            followers: userData._count.followedBy,
            following: userData._count.following,
          },
        }}
        isCurrentUser={true}
      />

      <FamilyPlanCard plan={planForSubscription(userData.subscriptionStatus)} familyMembers={0} />

      {/* Tabs */}
      <div className="flex gap-8 border-b border-stone-200 mb-8">
        <Link
          href="/profile?tab=recipes"
          className={`pb-4 px-2 font-bold text-lg transition-colors border-b-2 ${
            activeTab === 'recipes'
              ? 'border-emerald-600 text-emerald-800'
              : 'border-transparent text-stone-600 hover:text-stone-900'
          }`}
        >
          Your recipes
        </Link>
        <Link
          href="/profile?tab=saved"
          className={`pb-4 px-2 font-bold text-lg transition-colors border-b-2 ${
            activeTab === 'saved'
              ? 'border-emerald-600 text-emerald-800'
              : 'border-transparent text-stone-600 hover:text-stone-900'
          }`}
        >
          Saved
        </Link>
      </div>

      <div className="recipe-grid">
        {displayRecipes.map((recipe) => (
          <div key={recipe.id} className="h-full">
            <RecipeCard recipe={recipe as RecipeWithDetails} />
          </div>
        ))}
      </div>

      {displayRecipes.length === 0 && (
        <div className="text-center py-20 bg-stone-50 rounded-3xl border border-stone-100">
          <p className="text-stone-700 text-lg">
            {activeTab === 'saved'
              ? "You haven't saved any recipes yet."
              : "You haven't created any recipes yet."}
          </p>
        </div>
      )}
    </div>
  );
}
