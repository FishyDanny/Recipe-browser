import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { isProfane } from '@/lib/moderation';
import { rateLimit } from '@/lib/rate-limit';
import { updateRecipeSchema } from '@/schemas/recipe';
import { RecipeService } from '@/services/recipe-service';
import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(req: Request, { params }: Params) {
  try {
    const { id } = await params;
    const recipe = await prisma.recipe.findUnique({
      where: { id },
      include: {
        author: {
          select: { id: true, name: true, image: true },
        },
        tags: true,
        comments: {
          include: {
            author: { select: { name: true, image: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: { likes: true, favorites: true },
        },
      },
    });

    if (!recipe) {
      return new NextResponse('Recipe not found', { status: 404 });
    }

    return NextResponse.json(recipe);
  } catch {
    return new NextResponse('Internal Error', { status: 500 });
  }
}

export async function PUT(req: Request, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Log in to edit recipes.' }, { status: 401 });

    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
    const { success } = rateLimit(`recipe-edit:${ip}`, 30, 60000);
    if (!success) {
      return NextResponse.json({ error: 'Too many edits. Wait a minute and try again.' }, { status: 429 });
    }

    const { id } = await params;
    const existingRecipe = await prisma.recipe.findUnique({
      where: { id },
      select: { id: true, authorId: true },
    });

    if (!existingRecipe) return NextResponse.json({ error: 'Recipe not found.' }, { status: 404 });
    if (existingRecipe.authorId !== session.user.id) {
      return NextResponse.json({ error: 'You can only edit your own recipes.' }, { status: 403 });
    }

    const body: unknown = await req.json();
    const parsed = updateRecipeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? 'Check the recipe and try again.',
          issues: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { title, description, remixNote } = parsed.data;
    if (isProfane(title) || isProfane(description ?? '') || isProfane(remixNote ?? '')) {
      return NextResponse.json({ error: 'Please reword the recipe before saving.' }, { status: 400 });
    }

    const updatedRecipe = await RecipeService.updateRecipe(id, parsed.data);

    revalidateTag('recipes', 'max');
    revalidateTag('homepage', 'max');
    return NextResponse.json({ id: updatedRecipe.id, slug: updatedRecipe.slug });
  } catch (error) {
    console.error('Update error:', error);
    return NextResponse.json({ error: 'Something went wrong saving the recipe.' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return new NextResponse('Unauthorized', { status: 401 });

    const { id } = await params;
    const existingRecipe = await prisma.recipe.findUnique({
      where: { id },
      select: { authorId: true },
    });

    if (!existingRecipe) return new NextResponse('Not Found', { status: 404 });
    if (existingRecipe.authorId !== session.user.id) {
      return new NextResponse('Forbidden', { status: 403 });
    }

    await prisma.recipe.delete({
      where: { id },
    });

    revalidateTag('recipes', 'max');
    revalidateTag('homepage', 'max');
    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse('Internal Error', { status: 500 });
  }
}
