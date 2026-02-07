import prisma from '@/lib/prisma';
import Link from 'next/link';
import { getSession } from '@/lib/auth-utils';
import { notFound, redirect } from 'next/navigation';
import { RecipeCard, RecipeWithDetails } from '@/components/RecipeCard';
import { ProfileHeader } from '@/components/ProfileHeader';

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}

async function getUserData(userId: string, currentUserId?: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      _count: {
        select: { recipes: true, followedBy: true, following: true },
      },
      followedBy: currentUserId
        ? {
            where: { followerId: currentUserId },
          }
        : false,
    },
  });

  if (!user) return null;

  return {
    ...user,
    isFollowing: user.followedBy?.length > 0,
  };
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
          ratings: { select: { value: true } },
          tags: true,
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

export default async function PublicProfilePage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const { tab } = await searchParams;
  const session = await getSession();

  // Redirect to own profile if ID matches
  if (session?.user?.id === id) {
    redirect('/profile');
  }

  const userData = await getUserData(id, session?.user?.id);
  if (!userData) notFound();

  const activeTab = tab === 'saved' ? 'saved' : 'recipes';

  // Logic: Only fetch saved recipes if the user allows it (isPublicSaved)
  let recipesToDisplay: Awaited<ReturnType<typeof getUserRecipes>> = [];

  if (activeTab === 'saved') {
    if (userData.isPublicSaved) {
      recipesToDisplay = await getSavedRecipes(id);
    }
  } else {
    recipesToDisplay = await getUserRecipes(id);
  }

  const displayRecipes = recipesToDisplay.map((r) => ({
    ...r,
    avgRating: calculateAverage(r.ratings),
  }));

  return (
    <div className="container mx-auto px-4 py-8">
      <ProfileHeader
        user={{
          ...userData,
          _count: {
            recipes: userData._count.recipes,
            followers: userData._count.followedBy,
            following: userData._count.following,
          },
        }}
        isCurrentUser={false}
        isFollowing={userData.isFollowing}
      />

      {/* Tabs */}
      <div className="flex gap-8 border-b border-stone-200 mb-8">
        <Link
          href={`/user/${id}?tab=recipes`}
          className={`pb-4 px-2 font-bold text-lg transition-colors border-b-2 ${
            activeTab === 'recipes'
              ? 'border-emerald-600 text-emerald-800'
              : 'border-transparent text-stone-400 hover:text-stone-600'
          }`}
        >
          Recipes
        </Link>

        {userData.isPublicSaved && (
          <Link
            href={`/user/${id}?tab=saved`}
            className={`pb-4 px-2 font-bold text-lg transition-colors border-b-2 ${
              activeTab === 'saved'
                ? 'border-emerald-600 text-emerald-800'
                : 'border-transparent text-stone-400 hover:text-stone-600'
            }`}
          >
            Saved Collection
          </Link>
        )}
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
          <p className="text-stone-500 text-lg">
            {activeTab === 'saved'
              ? 'This collection is empty.'
              : 'No recipes posted yet.'}
          </p>
        </div>
      )}
    </div>
  );
}
