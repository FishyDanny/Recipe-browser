import prisma from '@/lib/prisma';
import { CreateRecipeInput } from '@/schemas/recipe';
import { customAlphabet } from 'nanoid';

const generateImportCode = customAlphabet(
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  8
);

export class RecipeService {
  static async createRecipe(data: CreateRecipeInput, userId: string) {
    return prisma.recipe.create({
      data: {
        title: data.title,
        description: data.description || '',
        ingredients: JSON.stringify(data.ingredients),
        instructions: JSON.stringify(data.instructions),
        servings: data.servings,
        authorId: userId,
        // ... handle tags and other fields
        importCode: generateImportCode(),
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
        importCode: generateImportCode(),
      },
    });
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
