'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createRecipeSchema } from '@/schemas/recipe';
import { RecipeService } from '@/services/recipe-service';
import { getSession } from '@/lib/auth-utils';

export async function createRecipeAction(formData: unknown) {
  const session = await getSession();
  if (!session?.user) {
    return { error: 'Unauthorized' };
  }

  const result = createRecipeSchema.safeParse(formData);

  if (!result.success) {
    return { error: 'Validation failed', issues: result.error.issues };
  }

  try {
    const recipe = await RecipeService.createRecipe(result.data, session.user.id);
    revalidatePath('/recipes');
    redirect(`/recipes/${recipe.id}`);
  } catch (error) {
    return { error: 'Failed to create recipe' };
  }
}
