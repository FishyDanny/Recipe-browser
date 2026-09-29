import prisma from '@/lib/prisma';
import { unstable_cache } from 'next/cache';
import { RecipeService } from '@/services/recipe-service';
import { parseRecipeIngredients, parseRecipeInstructions } from '@/lib/recipeDataSafety';
import type { DiffableRecipe } from '@/lib/recipe-diff';

/** Finds a recipe's id from a slug, or from an old id-style URL. */
export async function resolveRecipeId(idOrSlug: string): Promise<string | null> {
  const bySlug = await prisma.recipe.findUnique({ where: { slug: idOrSlug }, select: { id: true } });
  if (bySlug) return bySlug.id;
  const byId = await prisma.recipe.findUnique({ where: { id: idOrSlug }, select: { id: true } });
  return byId?.id ?? null;
}

async function loadRecipeDetail(id: string) {
  const data = await prisma.recipe.findUnique({
    where: { id },
    include: {
      author: { select: { id: true, name: true, image: true } },
      tags: true,
      parentRecipe: {
        select: { id: true, title: true, slug: true, author: { select: { name: true } } },
      },
      comments: {
        include: {
          author: {
            select: {
              name: true,
              image: true,
              // The commenter's own rating of this recipe, matched by id (not the URL slug).
              ratings: { where: { recipeId: id }, select: { value: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
      _count: { select: { likes: true, favorites: true } },
    },
  });
  // Serialise dates so the cached value is plain JSON.
  return data ? (JSON.parse(JSON.stringify(data)) as typeof data) : null;
}

export const getRecipeDetail = unstable_cache(loadRecipeDetail, ['recipe-detail-by-id'], {
  revalidate: 120,
  tags: ['recipes'],
});

export const getFamilyTreeRows = unstable_cache(
  (id: string) => RecipeService.getFamilyTree(id),
  ['recipe-family-tree'],
  { revalidate: 120, tags: ['recipes'] }
);

export async function getUserInteractions(recipeId: string, userId?: string) {
  if (!userId) return { liked: false, favorited: false, userRating: null };

  const [like, favorite, rating] = await Promise.all([
    prisma.like.findUnique({ where: { userId_recipeId: { userId, recipeId } } }),
    prisma.favorite.findUnique({ where: { userId_recipeId: { userId, recipeId } } }),
    prisma.rating.findUnique({ where: { userId_recipeId: { userId, recipeId } } }),
  ]);

  return {
    liked: !!like,
    favorited: !!favorite,
    userRating: rating?.value ?? null,
  };
}

interface DiffSource {
  title: string;
  servings: number;
  prepTime: number | null;
  cookTime: number | null;
  measureSystem: 'metric' | 'us';
  ingredients: string;
  instructions: string;
}

export function toDiffable(recipe: DiffSource): DiffableRecipe {
  return {
    title: recipe.title,
    servings: recipe.servings,
    prepTime: recipe.prepTime,
    cookTime: recipe.cookTime,
    measureSystem: recipe.measureSystem,
    ingredients: parseRecipeIngredients(recipe.ingredients),
    instructions: parseRecipeInstructions(recipe.instructions).map((step) => step.text),
  };
}
