import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { resolveRecipeId } from '@/lib/server/recipe-detail';
import { RecipeForm, type RecipeFormValues } from '@/components/recipe-form/RecipeForm';
import {
  parseRecipeFaqs,
  parseRecipeIngredients,
  parseRecipeInstructions,
  parseRecipePhotos,
} from '@/lib/recipeDataSafety';
import { toFormUnit } from '@/lib/units';

interface PageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: 'Edit recipe',
  robots: { index: false },
};

export default async function EditRecipePage({ params }: PageProps) {
  const session = await getSession();
  const { id: idOrSlug } = await params;
  if (!session) redirect(`/login?callbackUrl=${encodeURIComponent(`/recipes/${idOrSlug}/edit`)}`);

  const id = await resolveRecipeId(idOrSlug);
  const recipe = id
    ? await prisma.recipe.findUnique({
        where: { id },
        include: { tags: true, parentRecipe: { select: { title: true } } },
      })
    : null;

  if (!recipe) notFound();
  if (recipe.authorId !== session.user.id) redirect(`/recipes/${recipe.slug}`);

  const ingredients = parseRecipeIngredients(recipe.ingredients);
  const instructions = parseRecipeInstructions(recipe.instructions);

  const initial: RecipeFormValues = {
    title: recipe.title,
    description: recipe.description,
    story: recipe.story ?? '',
    coverImage: parseRecipePhotos(recipe.photos)[0] ?? '',
    prepTime: recipe.prepTime?.toString() ?? '',
    cookTime: recipe.cookTime?.toString() ?? '',
    servings: recipe.servings.toString(),
    difficulty: recipe.difficulty ?? '',
    measureSystem: recipe.measureSystem,
    tags: recipe.tags.map((tag) => tag.name),
    ingredients: ingredients.length
      ? ingredients.map((ingredient) => ({
          name: ingredient.name,
          quantity: String(ingredient.quantity),
          unit: toFormUnit(ingredient.unit),
        }))
      : [{ name: '', quantity: '', unit: '' }],
    instructions: instructions.length ? instructions : [{ text: '' }],
    faqs: parseRecipeFaqs(recipe.faqs),
    remixNote: recipe.remixNote ?? '',
  };

  return (
    <div className="container mx-auto px-4 py-8 md:py-12 max-w-2xl">
      <h1 className="text-4xl font-bold text-stone-900 mb-8">Edit recipe</h1>
      <RecipeForm mode="edit" recipeId={recipe.id} initial={initial} parentTitle={recipe.parentRecipe?.title ?? null} />
    </div>
  );
}
