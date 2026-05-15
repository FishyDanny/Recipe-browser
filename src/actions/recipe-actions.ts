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
    const recipe = await RecipeService.createRecipe(
      result.data,
      session.user.id
    );
    revalidatePath('/recipes');
    redirect(`/recipes/${recipe.slug}`);
  } catch {
    return { error: 'Failed to create recipe' };
  }
}

export async function remixRecipeAction(originalId: string) {
  const session = await getSession();
  if (!session?.user) {
    return { error: 'Unauthorized' };
  }

  try {
    const newRecipe = await RecipeService.remixRecipe(
      originalId,
      session.user.id
    );
    revalidatePath('/recipes');
    return { success: true, newRecipeId: newRecipe.id, newRecipeSlug: newRecipe.slug };
  } catch {
    return { error: 'Failed to remix recipe' };
  }
}
