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
  const { content, rating, photos } = await req.json();

  if (
    (!content || !content.trim()) &&
    rating === undefined &&
    (!photos || photos.length === 0)
  ) {
    return new NextResponse('Missing content, rating, or photos', {
      status: 400,
    });
  }

  try {
    // 1. Handle Rating (Upsert)
    if (rating !== undefined && rating !== null) {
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
    } else if (rating === null) {
      // Clear rating if explicitly null (optional feature)
      // await prisma.rating.delete(...) - handled in separate endpoint usually, but can do here
    }

    // 2. Handle Comment (Create)
    let comment = null;
    if ((content && content.trim()) || (photos && photos.length > 0)) {
      comment = await prisma.comment.create({
        data: {
          content: content || '', // Allow empty content if just posting photos
          photos: photos ? JSON.stringify(photos) : undefined,
          recipeId: id,
          authorId: session.user.id,
        },
        include: {
          author: {
            select: {
              name: true,
              image: true,
              ratings: {
                where: { recipeId: id },
                select: { value: true },
              },
            },
          },
        },
      });
    }

    // Return the comment if created, or success status
    if (comment) {
      revalidateTag('recipes', 'max');
      revalidateTag('homepage', 'max');
      // Flatten the rating structure for the UI
      const userRating = comment.author.ratings[0]?.value || null;
      return NextResponse.json({ ...comment, rating: userRating });
    } else {
      revalidateTag('recipes', 'max');
      revalidateTag('homepage', 'max');
      return NextResponse.json({ success: true });
    }
  } catch (error) {
    console.error(error);
    return new NextResponse('Internal Error', { status: 500 });
  }
}
