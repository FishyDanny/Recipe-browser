import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit') || '10');
    const page = parseInt(searchParams.get('page') || '1');
    const skip = (page - 1) * limit;

    const recipes = await prisma.recipe.findMany({
      take: limit,
      skip: skip,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        author: {
          select: { name: true, image: true },
        },
        tags: true,
        _count: {
          select: { likes: true, favorites: true, comments: true },
        },
      },
    });

    return NextResponse.json(recipes);
  } catch (error) {
    return new NextResponse('Internal Error', { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();

    if (!session) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const body = await req.json();
    const {
      title,
      description,
      ingredients,
      instructions,
      prepTime,
      cookTime,
      servings,
      tags, // Array of strings
      imageUrl, // Single URL for now
      story,
      faqs,
    } = body;

    if (!title || !description || !ingredients || !instructions) {
      return new NextResponse('Missing required fields', { status: 400 });
    }

    // Generate a unique 8-character safe alphanumeric import code
    // Excludes: 0, O, 1, I, L to avoid confusion
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let importCode = '';
    const randomBytesBuffer = randomBytes(8);
    for (let i = 0; i < 8; i++) {
      importCode += chars[randomBytesBuffer[i] % chars.length];
    }

    const recipe = await prisma.recipe.create({
      data: {
        title,
        description,
        ingredients: JSON.stringify(ingredients), // Storing as JSON string per schema
        instructions: JSON.stringify(instructions), // Storing as JSON string per schema
        photos: imageUrl ? JSON.stringify([imageUrl]) : null, // Store as JSON array
        story,
        faqs: faqs ? JSON.stringify(faqs) : null,
        prepTime: prepTime ? parseInt(prepTime) : null,
        cookTime: cookTime ? parseInt(cookTime) : null,
        servings: servings ? parseInt(servings) : 4,
        importCode,
        authorId: session.user.id,
        tags: {
          connectOrCreate: tags?.map((tag: string) => ({
            where: { name: tag.trim().toLowerCase() },
            create: { name: tag.trim().toLowerCase() },
          })),
        },
      },
    });

    return NextResponse.json(recipe);
  } catch (error) {
    console.error('Recipe creation error:', error);
    return new NextResponse('Internal Error', { status: 500 });
  }
}
