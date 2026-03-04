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
  const userId = session.user.id;

  try {
    const existing = await prisma.favorite.findUnique({
      where: { userId_recipeId: { userId, recipeId: id } },
    });

    if (existing) {
      await prisma.favorite.delete({
        where: { userId_recipeId: { userId, recipeId: id } },
      });
      revalidateTag('recipes', 'max');
      revalidateTag('homepage', 'max');
      return NextResponse.json({ favorited: false });
    } else {
      await prisma.favorite.create({
        data: { userId, recipeId: id },
      });
      revalidateTag('recipes', 'max');
      revalidateTag('homepage', 'max');
      return NextResponse.json({ favorited: true });
    }
  } catch (_error) {
    return new NextResponse('Internal Error', { status: 500 });
  }
}
