import prisma from '@/lib/prisma';
import { parseRecipeFaqs, parseRecipeIngredients, parseRecipeInstructions, parseRecipePhotos } from '@/lib/recipeDataSafety';

/**
 * Self-serve data export and account deletion (Australian Privacy
 * Principles 12 and 13, and what the privacy page promises).
 */

export const ACCOUNT_EXPORT_VERSION = 1;

export interface AccountExport {
  exportVersion: number;
  exportedAt: string;
  notes: string;
  profile: {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    image: string | null;
    bio: string | null;
    isPublicSaved: boolean;
    xp: number;
    subscriptionStatus: string;
    createdAt: string;
  };
  recipes: {
    id: string;
    slug: string;
    title: string;
    description: string;
    prepTime: number | null;
    cookTime: number | null;
    servings: number;
    difficulty: string | null;
    measureSystem: string;
    ingredients: ReturnType<typeof parseRecipeIngredients>;
    instructions: ReturnType<typeof parseRecipeInstructions>;
    photos: string[];
    story: string | null;
    faqs: ReturnType<typeof parseRecipeFaqs>;
    tags: string[];
    importCode: string;
    remixOf: string | null;
    remixNote: string | null;
    createdAt: string;
    updatedAt: string;
  }[];
  comments: { recipeSlug: string; content: string; photos: string[]; createdAt: string }[];
  ratings: { recipeSlug: string; value: number; updatedAt: string }[];
  likes: { recipeSlug: string; createdAt: string }[];
  saved: { recipeSlug: string; createdAt: string }[];
  following: { id: string; name: string }[];
  followers: { id: string; name: string }[];
  mealPlan: { date: string; mealType: string; recipeSlug: string }[];
  shoppingList: { ingredientName: string; quantity: string | null; isChecked: boolean }[];
}

const iso = (date: Date) => date.toISOString();

/**
 * Everything a cook has put into RecipeBrowser, as plain JSON. Password
 * hashes, sessions and sign-in tokens are never read, so they cannot leak
 * into the file.
 */
export async function buildAccountExport(userId: string, now: Date = new Date()): Promise<AccountExport | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      image: true,
      bio: true,
      isPublicSaved: true,
      xp: true,
      subscriptionStatus: true,
      createdAt: true,
    },
  });
  if (!user) return null;

  const [recipes, comments, ratings, likes, saved, following, followers, mealPlan, shoppingItems] = await Promise.all([
    prisma.recipe.findMany({
      where: { authorId: userId },
      orderBy: { createdAt: 'asc' },
      include: { tags: { select: { name: true } }, parentRecipe: { select: { slug: true } } },
    }),
    prisma.comment.findMany({
      where: { authorId: userId },
      orderBy: { createdAt: 'asc' },
      select: { content: true, photos: true, createdAt: true, recipe: { select: { slug: true } } },
    }),
    prisma.rating.findMany({
      where: { userId },
      select: { value: true, updatedAt: true, recipe: { select: { slug: true } } },
    }),
    prisma.like.findMany({ where: { userId }, select: { createdAt: true, recipe: { select: { slug: true } } } }),
    prisma.favorite.findMany({ where: { userId }, select: { createdAt: true, recipe: { select: { slug: true } } } }),
    prisma.follows.findMany({ where: { followerId: userId }, select: { following: { select: { id: true, name: true } } } }),
    prisma.follows.findMany({ where: { followingId: userId }, select: { follower: { select: { id: true, name: true } } } }),
    prisma.mealPlan.findMany({
      where: { userId },
      orderBy: [{ date: 'asc' }, { mealType: 'asc' }],
      select: { date: true, mealType: true, recipe: { select: { slug: true } } },
    }),
    prisma.shoppingListItem.findMany({
      where: { shoppingList: { userId } },
      orderBy: { createdAt: 'asc' },
      select: { ingredientName: true, quantity: true, isChecked: true },
    }),
  ]);

  return {
    exportVersion: ACCOUNT_EXPORT_VERSION,
    exportedAt: iso(now),
    notes:
      'Your RecipeBrowser data. Passwords, sign-in sessions and tokens are not included. Photos are included as they were uploaded.',
    profile: { ...user, createdAt: iso(user.createdAt) },
    recipes: recipes.map((recipe) => ({
      id: recipe.id,
      slug: recipe.slug,
      title: recipe.title,
      description: recipe.description,
      prepTime: recipe.prepTime,
      cookTime: recipe.cookTime,
      servings: recipe.servings,
      difficulty: recipe.difficulty,
      measureSystem: recipe.measureSystem,
      ingredients: parseRecipeIngredients(recipe.ingredients),
      instructions: parseRecipeInstructions(recipe.instructions),
      photos: parseRecipePhotos(recipe.photos),
      story: recipe.story,
      faqs: parseRecipeFaqs(recipe.faqs),
      tags: recipe.tags.map((tag) => tag.name),
      importCode: recipe.importCode,
      remixOf: recipe.parentRecipe?.slug ?? null,
      remixNote: recipe.remixNote,
      createdAt: iso(recipe.createdAt),
      updatedAt: iso(recipe.updatedAt),
    })),
    comments: comments.map((comment) => ({
      recipeSlug: comment.recipe.slug,
      content: comment.content,
      photos: parseRecipePhotos(comment.photos),
      createdAt: iso(comment.createdAt),
    })),
    ratings: ratings.map((rating) => ({ recipeSlug: rating.recipe.slug, value: rating.value, updatedAt: iso(rating.updatedAt) })),
    likes: likes.map((like) => ({ recipeSlug: like.recipe.slug, createdAt: iso(like.createdAt) })),
    saved: saved.map((save) => ({ recipeSlug: save.recipe.slug, createdAt: iso(save.createdAt) })),
    following: following.map((row) => row.following),
    followers: followers.map((row) => row.follower),
    mealPlan: mealPlan.map((entry) => ({
      date: iso(entry.date).slice(0, 10),
      mealType: entry.mealType,
      recipeSlug: entry.recipe.slug,
    })),
    shoppingList: shoppingItems,
  };
}

export function exportFileName(now: Date = new Date()): string {
  return `recipebrowser-data-${iso(now).slice(0, 10)}.json`;
}

export interface DeletedAccountSummary {
  recipes: number;
}

/**
 * Deletes a cook's account and everything that belongs to it, in one
 * transaction. Deleting the user row cascades to sessions, sign-in accounts,
 * recipes, comments, ratings, likes, saves, meal plans and shopping lists.
 * Follows are removed first because their foreign keys restrict deletes.
 * Other cooks' remixes of these recipes stay, with the link to the original
 * cleared by the database (ON DELETE SET NULL).
 */
export async function deleteAccount(userId: string, email: string): Promise<DeletedAccountSummary> {
  return prisma.$transaction(async (tx) => {
    const recipes = await tx.recipe.count({ where: { authorId: userId } });
    await tx.follows.deleteMany({ where: { OR: [{ followerId: userId }, { followingId: userId }] } });
    // Sponsor impressions keep only a plain user id, with no foreign key.
    await tx.sponsorImpression.updateMany({ where: { userId }, data: { userId: null } });
    // Outstanding email verification or reset tokens for this address.
    await tx.verification.deleteMany({ where: { OR: [{ identifier: email }, { value: userId }] } });
    await tx.user.delete({ where: { id: userId } });
    return { recipes };
  });
}
