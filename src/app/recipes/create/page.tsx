import type { Metadata } from 'next';
import { EMPTY_RECIPE, RecipeForm } from '@/components/recipe-form/RecipeForm';

export const metadata: Metadata = {
  title: 'Share a recipe',
};

export default function CreateRecipePage() {
  return (
    <div className="container mx-auto px-4 py-8 md:py-12 max-w-2xl">
      <h1 className="text-4xl font-bold text-stone-900 mb-2">Share a recipe</h1>
      <p className="text-stone-700 mb-8">
        Type it in the way you cook it. If it came from a US site, choose US measures and readers can convert it to
        Australian cups, spoons and °C with one tap.
      </p>
      <RecipeForm mode="create" initial={EMPTY_RECIPE} />
    </div>
  );
}
