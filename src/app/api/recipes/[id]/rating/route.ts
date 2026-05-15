import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

interface Params {
  params: Promise<{ id: string }>;
}

export async function POST(req: Request, { params }: Params) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const { id } = await params;
  const { rating } = await req.json();

  if (rating !== null && (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5)) {
    return new NextResponse('Rating must be an integer between 1 and 5', { status: 400 });
  }

  try {
    if (rating === null) {
      await prisma.rating.deleteMany({
        where: {
          userId: session.user.id,
          recipeId: id,
        },
      });
    } else {
      await prisma.rating.upsert({
        where: {
          userId_recipeId: {
            userId: session.user.id,
            recipeId: id,
          },
        },
        update: { value: parseInt(rating) },
        create: {
          userId: session.user.id,
          recipeId: id,
          value: parseInt(rating),
        },
      });
    }
    revalidateTag('recipes', 'max');
    revalidateTag('homepage', 'max');
    return NextResponse.json({ success: true });
  } catch {
    return new NextResponse('Internal Error', { status: 500 });
  }
}
