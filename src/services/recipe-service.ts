import prisma from '@/lib/prisma';
import { sanitizeImageSrc } from '@/lib/recipeDataSafety';
import { CreateRecipeInput } from '@/schemas/recipe';
import { customAlphabet } from 'nanoid';

const IMPORT_CODE_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const IMPORT_CODE_LENGTH = 8;
const MAX_IMPORT_CODE_ATTEMPTS = 5;
const generateImportCode = customAlphabet(IMPORT_CODE_ALPHABET, IMPORT_CODE_LENGTH);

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

    const sanitizedPhotos = (data.photos ?? [])
      .map((photo) => sanitizeImageSrc(photo))
      .filter((photo): photo is string => photo !== null);
    const sanitizedImageUrl = sanitizeImageSrc(data.imageUrl);
    const photos =
      sanitizedPhotos.length > 0
        ? JSON.stringify(sanitizedPhotos)
        : sanitizedImageUrl
          ? JSON.stringify([sanitizedImageUrl])
          : null;
    const instructions = data.instructions.map((instruction) => {
      const image = sanitizeImageSrc(instruction.image);

      return image
        ? { text: instruction.text, image }
        : { text: instruction.text };
    });

    return prisma.recipe.create({
      data: {
        title: data.title,
        description: data.description || '',
        ingredients: JSON.stringify(data.ingredients),
        instructions: JSON.stringify(instructions),
        prepTime: data.prepTime ?? null,
        cookTime: data.cookTime ?? null,
        servings: data.servings,
        story: data.story || null,
        photos,
        faqs:
          data.faqs && data.faqs.length > 0 ? JSON.stringify(data.faqs) : null,
        authorId: userId,
        importCode,
        tags,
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
          select: { id: true, title: true, author: { select: { name: true } } },
        },
        remixes: {
          select: { id: true, title: true, author: { select: { name: true } } },
          take: 5,
        },
      },
    });
  }

  static async remixRecipe(originalId: string, userId: string) {
    const original = await prisma.recipe.findUnique({
      where: { id: originalId },
    });
    if (!original) throw new Error('Recipe not found');
    const importCode = await buildUniqueImportCode();

    return prisma.recipe.create({
      data: {
        title: `Remix of ${original.title}`,
        description: original.description,
        ingredients: original.ingredients,
        instructions: original.instructions,
        servings: original.servings,
        prepTime: original.prepTime,
        cookTime: original.cookTime,
        story: original.story,
        faqs: original.faqs,
        photos: original.photos,
        authorId: userId,
        parentRecipeId: original.id,
        importCode,
      },
    });
  }

  static async getRecipeIdByImportCode(importCode: string) {
    const recipe = await prisma.recipe.findUnique({
      where: { importCode },
      select: { id: true },
    });

    return recipe?.id ?? null;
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
    const rows = await prisma.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "Recipe"
      ORDER BY RANDOM()
      LIMIT 1
    `;

    return rows[0]?.id ?? null;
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
}
