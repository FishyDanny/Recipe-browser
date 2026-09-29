import prisma from '@/lib/prisma';
import { sanitizeImageSrc } from '@/lib/recipeDataSafety';
import { CreateRecipeInput } from '@/schemas/recipe';
import { generateImportCode } from '@/lib/import-code';
import { sanitiseStoryForStorage } from '@/lib/server/story-html';
import { generateUniqueSlug } from '@/lib/slug';
import type { Prisma } from '@prisma/client';
import type { FamilyTreeEntry } from '@/lib/family-tree';

const MAX_IMPORT_CODE_ATTEMPTS = 5;

const recipeCardSelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  prepTime: true,
  cookTime: true,
  servings: true,
  difficulty: true,
  measureSystem: true,
  parentRecipeId: true,
  photos: true,
  author: { select: { id: true, name: true, image: true } },
  _count: { select: { likes: true, favorites: true, comments: true } },
} satisfies Prisma.RecipeSelect;

export type FamilyTreeNode = FamilyTreeEntry;

interface FamilyTreeRow {
  id: string;
  parentRecipeId: string | null;
  depth: number | bigint;
  title: string;
  slug: string;
  remixNote: string | null;
  createdAt: Date;
  authorName: string;
}

type HomeRecipe = Prisma.RecipeGetPayload<{ select: typeof recipeCardSelect }> & {
  avgRating: string | null;
};

function normalizeTags(tags?: string[]) {
  if (!tags?.length) {
    return undefined;
  }

  const uniqueTags = Array.from(
    new Set(tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean))
  );

  if (uniqueTags.length === 0) {
    return undefined;
  }

  return {
    connectOrCreate: uniqueTags.map((tag) => ({
      where: { name: tag },
      create: { name: tag },
    })),
  };
}

function prepareRecipeMedia(data: CreateRecipeInput) {
  const sanitisedPhotos = (data.photos ?? [])
    .map((photo) => sanitizeImageSrc(photo))
    .filter((photo): photo is string => photo !== null);
  const sanitisedImageUrl = sanitizeImageSrc(data.imageUrl);
  const photos =
    sanitisedPhotos.length > 0
      ? JSON.stringify(sanitisedPhotos)
      : sanitisedImageUrl
        ? JSON.stringify([sanitisedImageUrl])
        : null;
  const instructions = data.instructions.map((instruction) => {
    const image = sanitizeImageSrc(instruction.image);
    return image ? { text: instruction.text, image } : { text: instruction.text };
  });
  return { photos, instructions };
}

async function buildUniqueImportCode() {
  for (let attempt = 0; attempt < MAX_IMPORT_CODE_ATTEMPTS; attempt += 1) {
    const code = generateImportCode();
    const existing = await prisma.recipe.findUnique({
      where: { importCode: code },
      select: { id: true },
    });

    if (!existing) {
      return code;
    }
  }

  throw new Error('Unable to generate unique import code');
}

export class RecipeService {
  static async createRecipe(data: CreateRecipeInput, userId: string) {
    const importCode = await buildUniqueImportCode();
    const tags = normalizeTags(data.tags);
    const slug = await generateUniqueSlug(data.title, async (s) => {
      const existing = await prisma.recipe.findUnique({ where: { slug: s }, select: { id: true } });
      return !!existing;
    });

    const { photos, instructions } = prepareRecipeMedia(data);

    return prisma.recipe.create({
      data: {
        title: data.title,
        slug,
        description: data.description || '',
        ingredients: JSON.stringify(data.ingredients),
        instructions: JSON.stringify(instructions),
        prepTime: data.prepTime ?? null,
        cookTime: data.cookTime ?? null,
        servings: data.servings,
        difficulty: data.difficulty ?? null,
        measureSystem: data.measureSystem ?? 'metric',
        story: sanitiseStoryForStorage(data.story),
        photos,
        faqs:
          data.faqs && data.faqs.length > 0 ? JSON.stringify(data.faqs) : null,
        authorId: userId,
        importCode,
        tags,
      },
    });
  }

  /** Replaces a recipe's content. The caller checks ownership and moderation. */
  static async updateRecipe(id: string, data: CreateRecipeInput) {
    const { photos, instructions } = prepareRecipeMedia(data);
    const tags = normalizeTags(data.tags);

    return prisma.recipe.update({
      where: { id },
      data: {
        title: data.title,
        description: data.description || '',
        ingredients: JSON.stringify(data.ingredients),
        instructions: JSON.stringify(instructions),
        prepTime: data.prepTime ?? null,
        cookTime: data.cookTime ?? null,
        servings: data.servings,
        difficulty: data.difficulty ?? null,
        measureSystem: data.measureSystem ?? undefined,
        remixNote: data.remixNote === undefined ? undefined : data.remixNote.trim() || null,
        story: sanitiseStoryForStorage(data.story),
        photos,
        faqs: data.faqs && data.faqs.length > 0 ? JSON.stringify(data.faqs) : null,
        tags: { set: [], ...(tags ?? {}) },
      },
    });
  }

  static async getRecipeById(id: string) {
    return prisma.recipe.findUnique({
      where: { id },
      include: {
        author: true,
        tags: true,
        parentRecipe: {
          select: { id: true, title: true, slug: true, author: { select: { name: true } } },
        },
        remixes: {
          select: { id: true, title: true, slug: true, author: { select: { name: true } } },
          take: 5,
        },
      },
    });
  }

  static async getRecipeBySlug(slug: string) {
    return prisma.recipe.findUnique({
      where: { slug },
      include: {
        author: true,
        tags: true,
        parentRecipe: {
          select: { id: true, title: true, slug: true, author: { select: { name: true } } },
        },
        remixes: {
          select: { id: true, title: true, slug: true, author: { select: { name: true } } },
          take: 5,
        },
      },
    });
  }

  static async remixRecipe(
    originalId: string,
    userId: string,
    options: { note?: string | null; remixerName?: string | null } = {}
  ) {
    const original = await prisma.recipe.findUnique({
      where: { id: originalId },
      include: { tags: { select: { id: true } } },
    });
    if (!original) throw new Error('Recipe not found');
    const importCode = await buildUniqueImportCode();
    const firstName = options.remixerName?.trim().split(/\s+/)[0];
    const title = firstName ? `${original.title} (${firstName}'s version)` : `Remix of ${original.title}`;
    const slug = await generateUniqueSlug(title, async (s) => {
      const existing = await prisma.recipe.findUnique({ where: { slug: s }, select: { id: true } });
      return !!existing;
    });

    return prisma.recipe.create({
      data: {
        title,
        slug,
        description: original.description,
        ingredients: original.ingredients,
        instructions: original.instructions,
        servings: original.servings,
        prepTime: original.prepTime,
        cookTime: original.cookTime,
        difficulty: original.difficulty,
        measureSystem: original.measureSystem,
        story: sanitiseStoryForStorage(original.story),
        faqs: original.faqs,
        photos: original.photos,
        authorId: userId,
        parentRecipeId: original.id,
        remixNote: options.note ?? null,
        importCode,
        tags: original.tags.length ? { connect: original.tags.map((tag) => ({ id: tag.id })) } : undefined,
      },
    });
  }

  /**
   * The whole family of versions a recipe belongs to: walks up to the
   * original (at most 10 generations), then back down through every remix
   * (at most 6 generations, 60 recipes). Depth caps also stop any cycle.
   */
  static async getFamilyTree(recipeId: string): Promise<FamilyTreeNode[]> {
    const rootRows = await prisma.$queryRaw<{ id: string }[]>`
      WITH RECURSIVE up AS (
        SELECT "id", "parentRecipeId", 0 AS depth FROM "Recipe" WHERE "id" = ${recipeId}
        UNION ALL
        SELECT r."id", r."parentRecipeId", up.depth + 1
        FROM "Recipe" r JOIN up ON r."id" = up."parentRecipeId"
        WHERE up.depth < 10
      )
      SELECT "id" FROM up ORDER BY depth DESC LIMIT 1
    `;
    const rootId = rootRows[0]?.id;
    if (!rootId) return [];

    const rows = await prisma.$queryRaw<FamilyTreeRow[]>`
      WITH RECURSIVE down AS (
        SELECT "id", "parentRecipeId", 0 AS depth FROM "Recipe" WHERE "id" = ${rootId}
        UNION ALL
        SELECT r."id", r."parentRecipeId", down.depth + 1
        FROM "Recipe" r JOIN down ON r."parentRecipeId" = down."id"
        WHERE down.depth < 6
      )
      SELECT d."id", d."parentRecipeId", d.depth, r."title", r."slug", r."remixNote", r."createdAt", u."name" AS "authorName"
      FROM down d
      JOIN "Recipe" r ON r."id" = d."id"
      JOIN "user" u ON u."id" = r."authorId"
      ORDER BY d.depth, r."createdAt"
      LIMIT 60
    `;

    return rows.map((row) => ({
      id: row.id,
      parentId: row.parentRecipeId,
      depth: Number(row.depth),
      title: row.title,
      slug: row.slug,
      remixNote: row.remixNote,
      authorName: row.authorName,
      createdAt: new Date(row.createdAt).toISOString(),
    }));
  }

  static async getRecipeIdByImportCode(importCode: string) {
    const recipe = await prisma.recipe.findUnique({
      where: { importCode },
      select: { id: true, slug: true },
    });

    return recipe ? { id: recipe.id, slug: recipe.slug } : null;
  }

  static async regenerateImportCode(recipeId: string, userId: string) {
    const recipe = await prisma.recipe.findUnique({
      where: { id: recipeId },
      select: { id: true, authorId: true },
    });

    if (!recipe) {
      throw new Error('Recipe not found');
    }

    if (recipe.authorId !== userId) {
      throw new Error('Forbidden');
    }

    const importCode = await buildUniqueImportCode();

    return prisma.recipe.update({
      where: { id: recipeId },
      data: { importCode },
      select: { importCode: true },
    });
  }

  static async getRandomRecipeId() {
    const rows = await prisma.$queryRaw<{ id: string; slug: string }[]>`
      SELECT "id", "slug"
      FROM "Recipe"
      ORDER BY RANDOM()
      LIMIT 1
    `;

    return rows[0] ? { id: rows[0].id, slug: rows[0].slug } : null;
  }

  static async getPopularRecipes(limit = 20) {
    const recipes = await prisma.recipe.findMany({
      take: limit * 2,
      orderBy: [
        { favorites: { _count: 'desc' } },
        { likes: { _count: 'desc' } },
        { createdAt: 'desc' },
      ],
      include: {
        author: { select: { name: true, image: true } },
        tags: true,
        _count: { select: { likes: true, favorites: true } },
      },
    });

    const scored = recipes.map((r) => ({
      ...r,
      engagement: r._count.favorites + r._count.likes,
    }));

    return scored
      .sort((a, b) => b.engagement - a.engagement)
      .slice(0, limit);
  }

static async getTrendingRecipes(limit = 5, days = 7) {
    const date = new Date();
    date.setDate(date.getDate() - days);

    const topLikes = await prisma.like.groupBy({
      by: ['recipeId'],
      where: { createdAt: { gte: date } },
      _count: { userId: true },
      orderBy: { _count: { userId: 'desc' } },
      take: limit,
    });

    const recipeIds = topLikes.map((l) => l.recipeId);

    const recipes = await prisma.recipe.findMany({
      where: { id: { in: recipeIds } },
      include: { author: true, _count: { select: { likes: true } } },
    });

    return recipeIds
      .map((id) => recipes.find((r) => r.id === id))
      .filter((r) => r !== undefined);
  }

  private static async getAverageRatingMap(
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

  private static attachAverageRatings(
    recipes: Prisma.RecipeGetPayload<{ select: typeof recipeCardSelect }>[],
    averageRatingMap: Map<string, string | null>
  ): HomeRecipe[] {
    return recipes.map((recipe) => ({
      ...recipe,
      avgRating: averageRatingMap.get(recipe.id) ?? null,
    }));
  }

  static async getHomepageData() {
    // Fetch all three categories in parallel
    const [trending, popular, recent] = await Promise.all([
      this.getTrendingRecipesWithCache(),
      this.getPopularRecipesWithCache(),
      this.getRecentRecipesWithCache(),
    ]);

    // Newest recipes always show; popular skips anything already shown as
    // new, and "liked this week" skips both, so no card appears twice.
    const recentIds = new Set(recent.map((r) => r.id));
    const dedupedPopular = popular.filter((r) => !recentIds.has(r.id));
    const shownIds = new Set([...recentIds, ...dedupedPopular.map((r) => r.id)]);

    return {
      trending: trending.filter((r) => !shownIds.has(r.id)),
      popular: dedupedPopular,
      recent,
    };
  }

  private static async getTrendingRecipesWithCache(): Promise<HomeRecipe[]> {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const trendingLikes = await prisma.like.groupBy({
      by: ['recipeId'],
      where: { createdAt: { gte: sevenDaysAgo } },
      _count: { userId: true },
      orderBy: { _count: { userId: 'desc' } },
      take: 5,
    });

    const recipeIds = trendingLikes.map((t) => t.recipeId);

    if (recipeIds.length === 0) return [];

    const recipes = await prisma.recipe.findMany({
      where: { id: { in: recipeIds } },
      select: recipeCardSelect,
    });

    const averageRatingMap = await this.getAverageRatingMap(recipeIds);
    const trendingCountByRecipeId = new Map(
      trendingLikes.map((item) => [item.recipeId, item._count.userId] as const)
    );

    return this.attachAverageRatings(recipes, averageRatingMap).sort((a, b) => {
      const scoreA = trendingCountByRecipeId.get(a.id) ?? 0;
      const scoreB = trendingCountByRecipeId.get(b.id) ?? 0;
      return scoreB - scoreA;
    });
  }

  private static async getPopularRecipesWithCache(): Promise<HomeRecipe[]> {
    const recipes = await prisma.recipe.findMany({
      take: 16,
      orderBy: [
        { favorites: { _count: 'desc' } },
        { likes: { _count: 'desc' } },
        { createdAt: 'desc' },
      ],
      select: recipeCardSelect,
    });

    const averageRatingMap = await this.getAverageRatingMap(recipes.map((r) => r.id));

    return this.attachAverageRatings(recipes, averageRatingMap)
      .map((r) => ({
        ...r,
        score: r._count.favorites * 2 + r._count.likes,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }

  private static async getRecentRecipesWithCache(): Promise<HomeRecipe[]> {
    const recipes = await prisma.recipe.findMany({
      take: 4,
      orderBy: { createdAt: 'desc' },
      select: recipeCardSelect,
    });

    const averageRatingMap = await this.getAverageRatingMap(recipes.map((r) => r.id));
    return this.attachAverageRatings(recipes, averageRatingMap);
  }

  static async getTags(): Promise<string[]> {
    const tags = await prisma.tag.findMany({
      orderBy: { name: 'asc' },
      select: { name: true },
    });
    return tags.map((t) => t.name);
  }

  static async getSavedRecipes(userId: string): Promise<HomeRecipe[]> {
    const favorites = await prisma.favorite.findMany({
      where: { userId },
      select: {
        recipe: {
          select: recipeCardSelect,
        },
      },
    });

    const recipes = favorites.map((favorite) => favorite.recipe);
    const averageRatingMap = await this.getAverageRatingMap(recipes.map((r) => r.id));

return this.attachAverageRatings(recipes, averageRatingMap);
  }
}
