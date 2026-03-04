import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { parsePositiveIntegerParam } from '@/lib/recipeDataSafety';
import { createRecipeSchema } from '@/schemas/recipe';
import { RecipeService } from '@/services/recipe-service';
import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;
const DEFAULT_PAGE = 1;
const MAX_PAGE = 10_000;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parsePositiveIntegerParam(
      searchParams.get('limit'),
      DEFAULT_LIMIT,
      1,
      MAX_LIMIT
    );
    const page = parsePositiveIntegerParam(
      searchParams.get('page'),
      DEFAULT_PAGE,
      1,
      MAX_PAGE
    );
    const skip = (page - 1) * limit;

    const recipes = await prisma.recipe.findMany({
      take: limit,
      skip: skip,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        author: {
          select: { id: true, name: true, image: true },
        },
        tags: true,
        _count: {
          select: { likes: true, favorites: true, comments: true },
        },
      },
    });

    return NextResponse.json(recipes);
  } catch {
    return new NextResponse('Internal Error', { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();

    if (!session) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const body: unknown = await req.json();
    const parsed = createRecipeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          issues: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const recipe = await RecipeService.createRecipe(parsed.data, session.user.id);
    revalidateTag('recipes', 'max');
    revalidateTag('homepage', 'max');

    return NextResponse.json(recipe);
  } catch (error) {
    console.error('Recipe creation error:', error);
    return new NextResponse('Internal Error', { status: 500 });
  }
}
