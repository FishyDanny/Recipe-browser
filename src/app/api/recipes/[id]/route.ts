import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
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
  } catch (_error) {
    return new NextResponse('Internal Error', { status: 500 });
  }
}

export async function PUT(req: Request, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return new NextResponse('Unauthorized', { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const {
      title,
      description,
      ingredients,
      instructions,
      prepTime,
      cookTime,
      servings,
      tags,
      story,
      photos,
      faqs,
    } = body;

    const existingRecipe = await prisma.recipe.findUnique({
      where: { id },
    });

    if (!existingRecipe) return new NextResponse('Not Found', { status: 404 });
    if (existingRecipe.authorId !== session.user.id) {
      return new NextResponse('Forbidden', { status: 403 });
    }

    const updatedRecipe = await prisma.recipe.update({
      where: { id },
      data: {
        title,
        description,
        ingredients: ingredients ? JSON.stringify(ingredients) : undefined,
        instructions: instructions ? JSON.stringify(instructions) : undefined,
        prepTime: prepTime ? parseInt(prepTime) : undefined,
        cookTime: cookTime ? parseInt(cookTime) : undefined,
        servings: servings ? parseInt(servings) : undefined,
        story,
        photos, // Already JSON string or null
        faqs: faqs ? JSON.stringify(faqs) : undefined,
        tags: tags
          ? {
              set: [], // Clear existing relations
              connectOrCreate: tags.map((tag: string) => ({
                where: { name: tag.trim().toLowerCase() },
                create: { name: tag.trim().toLowerCase() },
              })),
            }
          : undefined,
      },
    });

    revalidateTag('recipes', 'max');
    revalidateTag('homepage', 'max');
    return NextResponse.json(updatedRecipe);
  } catch (error) {
    console.error('Update error:', error);
    return new NextResponse('Internal Error', { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return new NextResponse('Unauthorized', { status: 401 });

    const { id } = await params;
    const existingRecipe = await prisma.recipe.findUnique({
      where: { id },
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
