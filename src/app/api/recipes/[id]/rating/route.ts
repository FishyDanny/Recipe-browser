import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';

interface Params {
  params: Promise<{ id: string }>;
}

const ratingBodySchema = z.object({ rating: z.number().int().min(1).max(5).nullable() });

export async function POST(req: Request, { params }: Params) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Log in to rate recipes.' }, { status: 401 });

  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 });
  }
  const parsed = ratingBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Rating must be a whole number from 1 to 5, or null to clear it.' },
      { status: 400 }
    );
  }
  const { rating } = parsed.data;

  const recipe = await prisma.recipe.findUnique({ where: { id }, select: { id: true } });
  if (!recipe) return NextResponse.json({ error: 'Recipe not found.' }, { status: 404 });

  try {
    if (rating === null) {
      await prisma.rating.deleteMany({ where: { userId: session.user.id, recipeId: id } });
    } else {
      await prisma.rating.upsert({
        where: { userId_recipeId: { userId: session.user.id, recipeId: id } },
        update: { value: rating },
        create: { userId: session.user.id, recipeId: id, value: rating },
      });
    }
    revalidateTag('recipes', 'max');
    revalidateTag('homepage', 'max');
    return NextResponse.json({ success: true, rating });
  } catch {
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 });
  }
}
