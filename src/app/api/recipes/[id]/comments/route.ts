import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { isProfane } from '@/lib/moderation';
import { rateLimit, rateLimitedResponse, rateLimitSubject } from '@/lib/rate-limit';
import { commentSchema } from '@/schemas/recipe';
import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

interface Params {
  params: Promise<{ id: string }>;
}

export async function POST(req: Request, { params }: Params) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Log in to comment.' }, { status: 401 });

  const limit = await rateLimit(`comment:${rateLimitSubject(req, session.user.id)}`, 30, 60_000); // 30 comments per min
  if (!limit.success) return rateLimitedResponse(limit, 'Slow down a little and try again.');

  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 });
  }

  const parsed = commentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Check your comment and try again.' },
      { status: 400 }
    );
  }
  const { content, rating, photos } = parsed.data;

  if (content && isProfane(content)) {
    return NextResponse.json({ error: 'Please reword your comment.' }, { status: 400 });
  }

  const recipe = await prisma.recipe.findUnique({ where: { id }, select: { id: true } });
  if (!recipe) return NextResponse.json({ error: 'Recipe not found.' }, { status: 404 });

  try {
    if (rating != null) {
      await prisma.rating.upsert({
        where: { userId_recipeId: { userId: session.user.id, recipeId: id } },
        update: { value: rating },
        create: { userId: session.user.id, recipeId: id, value: rating },
      });
    }

    let comment = null;
    const text = content?.trim() ?? '';
    if (text || (photos && photos.length > 0)) {
      comment = await prisma.comment.create({
        data: {
          content: text,
          photos: photos && photos.length > 0 ? JSON.stringify(photos) : undefined,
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

    revalidateTag('recipes', 'max');
    revalidateTag('homepage', 'max');
    if (comment) {
      const userRating = comment.author.ratings[0]?.value || null;
      return NextResponse.json({ ...comment, rating: userRating });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 });
  }
}
