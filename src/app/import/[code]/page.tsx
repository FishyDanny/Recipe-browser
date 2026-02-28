import { RecipeService } from '@/services/recipe-service';
import { notFound, redirect } from 'next/navigation';

interface ImportCodePageProps {
  params: Promise<{ code: string }>;
}

export default async function ImportCodePage({ params }: ImportCodePageProps) {
  const { code } = await params;
  const normalizedCode = code.trim().toUpperCase();

  if (!/^[A-Z0-9]{8}$/.test(normalizedCode)) {
    notFound();
  }

  const recipeId = await RecipeService.getRecipeIdByImportCode(normalizedCode);

  if (!recipeId) {
    notFound();
  }

  redirect(`/recipes/${recipeId}`);
}
