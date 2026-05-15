import { NextResponse } from 'next/server';
import { RecipeService } from '@/services/recipe-service';

export async function GET(req: Request) {
  try {
    const recipeData = await RecipeService.getRandomRecipeId();
    const accept = req.headers.get('accept') ?? '';
    const wantsJson = accept.includes('application/json');

    if (!recipeData) {
      if (wantsJson) {
        return NextResponse.json({ error: 'No recipes found' }, { status: 404 });
      }
      return NextResponse.redirect(new URL('/recipes', req.url));
    }

    if (wantsJson) {
      return NextResponse.json({ id: recipeData.id, slug: recipeData.slug });
    }
    return NextResponse.redirect(new URL(`/recipes/${recipeData.slug}`, req.url));
  } catch (error) {
    console.error('Error fetching random recipe:', error);
    if (req.headers.get('accept')?.includes('application/json')) {
      return NextResponse.json({ error: 'Failed to get random recipe' }, { status: 500 });
    }
    return NextResponse.redirect(new URL('/recipes', req.url));
  }
}
