import { RecipeService } from '@/services/recipe-service';
import { NextResponse } from 'next/server';

interface Params {
  params: Promise<{ code: string }>;
}

export async function GET(_req: Request, { params }: Params) {
  try {
    const { code } = await params;
    const normalizedCode = code.trim().toUpperCase();

    if (!/^[A-Z0-9]{8}$/.test(normalizedCode)) {
      return new NextResponse('Invalid code', { status: 400 });
    }

    const recipeData = await RecipeService.getRecipeIdByImportCode(normalizedCode);

    if (!recipeData) {
      return new NextResponse('Recipe not found', { status: 404 });
    }

    return NextResponse.json({ id: recipeData.id, slug: recipeData.slug });
  } catch {
    return new NextResponse('Internal Error', { status: 500 });
  }
}
