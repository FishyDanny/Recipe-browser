import { NextResponse } from 'next/server';
import { RecipeService } from '@/services/recipe-service';

export async function GET(req: Request) {
  try {
    const recipeId = await RecipeService.getRandomRecipeId();

    if (!recipeId) {
      return NextResponse.redirect(new URL('/recipes', req.url));
    }

    return NextResponse.redirect(new URL(`/recipes/${recipeId}`, req.url));
  } catch (error) {
    console.error('Error fetching random recipe:', error);
    return NextResponse.redirect(new URL('/recipes', req.url));
  }
}
