import type { Metadata } from 'next'
import prisma from '@/lib/prisma';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { unstable_cache } from 'next/cache';
import {
  Clock,
  ChefHat,
  User,
  ArrowDown,
  GitBranch,
  ArrowRight,
} from 'lucide-react';
import { getSession } from '@/lib/auth-utils';
import { RecipeInteractions } from '@/components/RecipeInteractions';
import { CommentsSection } from '@/components/CommentsSection';
import { RecipeOwnerActions } from '@/components/RecipeOwnerActions';
import { RecipeDetailImage } from '@/components/RecipeDetailImage';
import { FAQViewer } from '@/components/FAQViewer';
import { RecipeIngredients } from '@/components/RecipeIngredients';
import { CookMode } from '@/components/CookMode';
import { SafeHTML } from '@/components/SafeHTML';
import { OrderIngredientsCard } from '@/components/OrderIngredientsCard';
import { NutritionBreakdown } from '@/components/NutritionBreakdown';
import {
  parseRecipeFaqs,
  parseRecipeIngredients,
  parseRecipeInstructions,
  parseRecipePhotos,
  sanitizeImageSrc,
} from '@/lib/recipeDataSafety';

const PLACEHOLDER_IMAGE = '/pestle-mortar-logo.png';

export async function generateMetadata(
  { params }: PageProps
): Promise<Metadata> {
  const { id } = await params;
  const recipe = await getRecipe(id);

  if (!recipe) {
    return {
      title: 'Recipe Not Found',
    };
  }

  const recipePhoto = parseRecipePhotos(recipe.photos)[0] ?? null;
  const description =
    recipe.description?.slice(0, 200) ||
    'Check out this delicious recipe on Recipe Browser';
  const canonicalUrl = `https://recipebrowser.dev/recipes/${recipe.slug}`;

  return {
    title: recipe.title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: recipe.title,
      description,
      url: canonicalUrl,
      type: 'website',
      images: [
        {
          url: recipePhoto || PLACEHOLDER_IMAGE,
          width: 1200,
          height: 630,
          alt: recipe.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: recipe.title,
      description,
      images: [recipePhoto || PLACEHOLDER_IMAGE],
    },
  };
}

interface PageProps {
  params: Promise<{ id: string }>;
}

const getCachedRecipe = unstable_cache(
  async (idOrSlug: string) => {
    // Try slug first, then fall back to ID for backward compatibility
    let data = await prisma.recipe.findUnique({
      where: { slug: idOrSlug },
      include: {
        author: { select: { id: true, name: true, image: true } },
        tags: true,
        sponsor: { select: { id: true, name: true, logoUrl: true } },
        parentRecipe: {
          select: { id: true, title: true, slug: true, author: { select: { name: true } } },
        },
        remixes: {
          select: { id: true, title: true, slug: true, author: { select: { name: true } } },
          take: 5,
        },
        comments: {
          include: {
            author: {
              select: {
                name: true,
                image: true,
                ratings: {
                  where: { recipeId: idOrSlug },
                  select: { value: true },
                },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { likes: true, favorites: true } },
      },
    });

    if (!data) {
      data = await prisma.recipe.findUnique({
        where: { id: idOrSlug },
        include: {
          author: { select: { id: true, name: true, image: true } },
          tags: true,
          sponsor: { select: { id: true, name: true, logoUrl: true } },
          parentRecipe: {
            select: { id: true, title: true, slug: true, author: { select: { name: true } } },
          },
          remixes: {
            select: { id: true, title: true, slug: true, author: { select: { name: true } } },
            take: 5,
          },
          comments: {
            include: {
              author: {
                select: {
                  name: true,
                  image: true,
                  ratings: {
                    where: { recipeId: idOrSlug },
                    select: { value: true },
                  },
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
          _count: { select: { likes: true, favorites: true } },
        },
      });
    }

    // Prevent 500 Server Error on Vercel: Serialize Prisma Date objects to strings
    return data ? (JSON.parse(JSON.stringify(data)) as typeof data) : null;
  },
  ['recipe-detail'],
  { revalidate: 120, tags: ['recipes'] }
);

async function getRecipe(id: string) {
  return getCachedRecipe(id);
}

async function getUserInteractions(recipeId: string, userId?: string) {
  if (!userId) return { liked: false, favorited: false, userRating: null };

  const [like, favorite, rating] = await Promise.all([
    prisma.like.findUnique({
      where: { userId_recipeId: { userId, recipeId } },
    }),
    prisma.favorite.findUnique({
      where: { userId_recipeId: { userId, recipeId } },
    }),
    prisma.rating.findUnique({
      where: { userId_recipeId: { userId, recipeId } },
    }),
  ]);

  return {
    liked: !!like,
    favorited: !!favorite,
    userRating: rating?.value ?? null,
  };
}

export default async function RecipeDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await getSession();
  const recipe = await getRecipe(id);

  if (!recipe) notFound();

  const { liked, favorited, userRating } = await getUserInteractions(
    id,
    session?.user?.id
  );

  const ingredients = parseRecipeIngredients(recipe.ingredients);
  const instructions = parseRecipeInstructions(recipe.instructions);
  const faqs = parseRecipeFaqs(recipe.faqs);
  const recipePhoto = parseRecipePhotos(recipe.photos)[0] ?? null;
  const sessionUserImage = sanitizeImageSrc(session?.user?.image);
  const authorImage = sanitizeImageSrc(recipe.author.image);

  // Fetch subscription status from DB (not available on session user type)
  let isProUser = false;
  if (session?.user?.id) {
    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { subscriptionStatus: true },
    });
    isProUser = dbUser?.subscriptionStatus === 'active';
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl pb-24">
      <div className="bg-white rounded-3xl overflow-hidden shadow-sm border border-stone-100">
        <RecipeDetailImage src={recipePhoto} alt={recipe.title} />

        <div className="p-8">
          <div className="flex flex-wrap gap-2 mb-4">
            {recipe.tags.map((tag) => (
              <span
                key={tag.id}
                className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-medium"
              >
                #{tag.name}
              </span>
            ))}
          </div>

          <div className="flex justify-between items-start mb-4">
            <h1 className="text-4xl font-bold text-stone-900 flex-1">
              {recipe.title}
            </h1>
            <div className="flex items-center gap-3">
              {sessionUserImage && (
                <Link
                  href="/profile"
                  className="w-10 h-10 rounded-full overflow-hidden border-2 border-white shadow-sm hover:scale-105 transition-transform"
                  title="Your Profile"
                >
                  <Image
                    src={sessionUserImage}
                    alt="Me"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </Link>
              )}
              <RecipeOwnerActions
                recipeId={recipe.id}
                recipeSlug={recipe.slug}
                recipeTitle={recipe.title}
                isOwner={session?.user?.id === recipe.authorId}
                initialImportCode={recipe.importCode}
              />
            </div>
          </div>

          <div className="flex items-center gap-6 text-stone-500 mb-8 pb-8 border-b border-stone-100 flex-wrap">
            <Link
              href={`/user/${recipe.author.id}`}
              className="flex items-center gap-2 hover:text-emerald-600 transition-colors"
            >
              {authorImage ? (
                <Image
                  src={authorImage}
                  alt={recipe.author.name || ''}
                  width={24}
                  height={24}
                  unoptimized
                  className="rounded-full object-cover"
                />
              ) : (
                <div className="w-6 h-6 bg-stone-200 rounded-full flex items-center justify-center">
                  <User size={14} />
                </div>
              )}
              <span className="font-medium text-stone-800">
                {recipe.author.name || 'Anonymous'}
              </span>
            </Link>

            {/* Lineage / History */}
            {(recipe.parentRecipe ||
              (recipe.remixes && recipe.remixes.length > 0)) && (
              <div className="relative group z-10">
                <button className="flex items-center gap-2 hover:text-purple-600 transition-colors">
                  <GitBranch size={18} />
                  <span>Recipe History</span>
                </button>
                <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-stone-100 p-4 opacity-0 group-hover:opacity-100 transition-opacity invisible group-hover:visible">
                  {recipe.parentRecipe && (
                    <div className="mb-4">
                      <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2">
                        Remixed From
                      </h4>
                      <Link
                        href={`/recipes/${recipe.parentRecipe.slug}`}
                        className="block group/link"
                      >
                        <div className="text-sm font-medium text-stone-800 group-hover/link:text-emerald-600 truncate">
                          {recipe.parentRecipe.title}
                        </div>
                        <div className="text-xs text-stone-500">
                          by {recipe.parentRecipe.author.name}
                        </div>
                      </Link>
                    </div>
                  )}
                  {recipe.remixes && recipe.remixes.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2">
                        Remixes
                      </h4>
                      <div className="space-y-2">
                        {recipe.remixes.map((remix) => (
                          <Link
                            key={remix.id}
                            href={`/recipes/${remix.slug}`}
                            className="block group/link"
                          >
                            <div className="flex items-center gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-medium text-stone-800 group-hover/link:text-emerald-600 truncate">
                                  {remix.title}
                                </div>
                                <div className="text-xs text-stone-500">
                                  by {remix.author.name}
                                </div>
                              </div>
                              <ArrowRight
                                size={12}
                                className="text-stone-300 group-hover/link:text-emerald-500"
                              />
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {recipe.prepTime && (
              <div className="flex items-center gap-2">
                <Clock size={18} />
                <span>{recipe.prepTime}m prep</span>
              </div>
            )}
            {recipe.cookTime && (
              <div className="flex items-center gap-2">
                <ChefHat size={18} />
                <span>{recipe.cookTime}m cook</span>
              </div>
            )}
          </div>

          <div className="flex flex-col md:flex-row gap-8 mb-8">
            <div className="flex-1">
              <RecipeInteractions
                recipeId={recipe.id}
                initialLikes={recipe._count.likes}
                initialFavorites={recipe._count.favorites}
                isLiked={liked}
                isFavorited={favorited}
                isAuthenticated={!!session}
              />
            </div>
            <div className="flex gap-2">
              <CookMode
                recipe={{
                  title: recipe.title,
                  ingredients: ingredients,
                  instructions: instructions,
                  baseServings: recipe.servings || 4,
                }}
              />
              <a
                href="#recipe-content"
                className="self-center px-4 py-3 bg-stone-100 text-stone-600 rounded-xl text-sm font-medium flex items-center gap-2 hover:bg-stone-200 transition-colors h-full"
              >
                <ArrowDown size={16} /> Skip to Recipe
              </a>
            </div>
          </div>

          {recipe.story && (
            <div className="mb-12 prose prose-stone max-w-none">
              <h2 className="text-2xl font-bold text-stone-800 mb-4">
                The Story
              </h2>
              <div className="text-stone-600 leading-relaxed space-y-4">
                <SafeHTML html={recipe.story} />
              </div>
            </div>
          )}

          <FAQViewer faqs={faqs} />

          <div
            id="recipe-content"
            className="grid md:grid-cols-[1fr_2fr] gap-12 mt-12 pt-12 border-t border-stone-100 scroll-mt-24"
          >
            <RecipeIngredients
              initialIngredients={ingredients}
              baseServings={recipe.servings || 4}
            />

            <OrderIngredientsCard
              ingredients={ingredients}
              recipeTitle={recipe.title}
            />

            <NutritionBreakdown
              nutrition={null}
              servings={recipe.servings || 4}
              currentServings={recipe.servings || 4}
              isPro={isProUser}
            />

            <div>
              <h3 className="text-xl font-bold text-stone-800 mb-4">
                Instructions
              </h3>
              <p className="text-sm text-stone-400 italic mb-4">
                * Instructions are written for the original recipe size (
                {recipe.servings} servings). Please use your best judgment if
                you have scaled the ingredients significantly.
              </p>
              <ol className="space-y-6">
                {instructions.map((step, i) => (
                  <li key={i} className="flex gap-4 flex-col">
                    <div className="flex gap-4">
                      <span className="flex items-center justify-center w-8 h-8 rounded-full bg-stone-100 text-stone-600 font-bold text-sm shrink-0">
                        {i + 1}
                      </span>
                      <p className="text-stone-600 leading-relaxed mt-1">
                        {step.text}
                      </p>
                    </div>
                    {step.image && (
                      <div className="ml-12">
                      <Image
                          src={step.image}
                          alt={`Step ${i + 1}`}
                          width={448}
                          height={256}
                          unoptimized
                          className="rounded-lg shadow-sm max-w-md w-full object-cover max-h-64"
                        />
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <CommentsSection
            recipeId={recipe.id}
            initialComments={recipe.comments}
            isAuthenticated={!!session}
            currentUserRating={userRating}
            currentUserId={session?.user?.id}
          />
        </div>
      </div>
    </div>
  );
}
