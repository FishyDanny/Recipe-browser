import { NextResponse } from 'next/server';
import { RecipeService } from '@/services/recipe-service';

export async function GET(req: Request) {
  try {
    const recipeId = await RecipeService.getRandomRecipeId();
    const accept = req.headers.get('accept') ?? '';
    const wantsJson = accept.includes('application/json');

    if (!recipeId) {
      if (wantsJson) {
        return NextResponse.json({ error: 'No recipes found' }, { status: 404 });
      }
      return NextResponse.redirect(new URL('/recipes', req.url));
    }

    if (wantsJson) {
      return NextResponse.json({ id: recipeId });
    }
    return NextResponse.redirect(new URL(`/recipes/${recipeId}`, req.url));
  } catch (error) {
    console.error('Error fetching random recipe:', error);
    if (req.headers.get('accept')?.includes('application/json')) {
      return NextResponse.json({ error: 'Failed to get random recipe' }, { status: 500 });
    }
    return NextResponse.redirect(new URL('/recipes', req.url));
  }
}
