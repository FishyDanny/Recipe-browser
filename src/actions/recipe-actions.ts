'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { RecipeService } from '@/services/recipe-service';
import { getSession } from '@/lib/auth-utils';
import { isProfane } from '@/lib/moderation';

export type RemixResult =
  | { success: true; newRecipeId: string; newRecipeSlug: string }
  | { error: string };

const MAX_REMIX_NOTE_LENGTH = 280;

export async function remixRecipeAction(originalId: string, note?: string): Promise<RemixResult> {
  const session = await getSession();
  if (!session?.user) {
    return { error: 'Log in to remix a recipe.' };
  }

  const trimmedNote = (note ?? '').trim().slice(0, MAX_REMIX_NOTE_LENGTH);
  if (trimmedNote && isProfane(trimmedNote)) {
    return { error: 'Please reword your note.' };
  }

  try {
    const newRecipe = await RecipeService.remixRecipe(originalId, session.user.id, {
      note: trimmedNote || null,
      remixerName: session.user.name,
    });
    revalidatePath('/recipes');
    revalidateTag('recipes', 'max');
    return { success: true, newRecipeId: newRecipe.id, newRecipeSlug: newRecipe.slug };
  } catch {
    return { error: 'Failed to remix recipe' };
  }
}
