import prisma from '@/lib/prisma';
import { CreateRecipeInput } from '@/schemas/recipe';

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
        importCode: Math.random().toString(36).substring(7).toUpperCase(), // Placeholder
      },
    });
  }

  static async getRecipeById(id: string) {
    return prisma.recipe.findUnique({
      where: { id },
      include: { author: true, tags: true },
    });
  }
}
