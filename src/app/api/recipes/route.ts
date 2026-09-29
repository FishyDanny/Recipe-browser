import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { coverImageFor, parsePositiveIntegerParam } from '@/lib/recipeDataSafety';
import { createRecipeSchema } from '@/schemas/recipe';
import { RecipeService } from '@/services/recipe-service';
import { isProfane } from '@/lib/moderation';
import { rateLimit, rateLimitedResponse, rateLimitSubject } from '@/lib/rate-limit';
import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;
const DEFAULT_PAGE = 1;
const MAX_PAGE = 10_000;

export async function GET(req: Request) {
  try {
    const rate = await rateLimit(`recipes-list:${rateLimitSubject(req)}`, 60, 60_000); // 60 GETs per min
    if (!rate.success) return rateLimitedResponse(rate, 'Too many requests. Wait a minute and try again.');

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

    const search = searchParams.get('search')?.trim().slice(0, 100);
    const recipes = await prisma.recipe.findMany({
      take: limit,
      skip: skip,
      where: search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        prepTime: true,
        cookTime: true,
        servings: true,
        difficulty: true,
        measureSystem: true,
        photos: true,
        createdAt: true,
        author: {
          select: { id: true, name: true, image: true },
        },
        tags: true,
        _count: {
          select: { likes: true, favorites: true, comments: true },
        },
      },
    });

    // Never send uploaded photos inline in a list; point at the cover route.
    const withCovers = recipes.map(({ photos, ...recipe }) => ({
      ...recipe,
      coverImage: coverImageFor(recipe.id, photos),
    }));

    return NextResponse.json(withCovers);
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

    const limit = await rateLimit(`recipes-create:${rateLimitSubject(req, session.user.id)}`, 10, 60_000); // 10 creations per min
    if (!limit.success) return rateLimitedResponse(limit, 'Too many new recipes. Wait a minute and try again.');

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          issues: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    if (isProfane(parsed.data.title) || isProfane(parsed.data.description || '')) {
      return NextResponse.json(
        { error: 'Profanity detected in recipe content' },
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
