import prisma from '@/lib/prisma';
import { parseRecipePhotos } from '@/lib/recipeDataSafety';
import { NextResponse } from 'next/server';

interface Params {
  params: Promise<{ id: string }>;
}

const DATA_URL = /^data:(image\/[a-z0-9.+-]+)(?:;[a-z0-9-]+=[a-z0-9-]+)*;base64,(.*)$/i;

/**
 * Serves a recipe's cover photo as a normal image, so recipe lists can use a
 * short URL instead of embedding an uploaded photo's data URL in the page.
 */
export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const recipe = await prisma.recipe.findUnique({ where: { id }, select: { photos: true, updatedAt: true } });
  const cover = recipe ? parseRecipePhotos(recipe.photos)[0] : undefined;
  if (!recipe || !cover) return new NextResponse('No cover photo', { status: 404 });

  // Only uploaded photos are served here. Web-address covers are linked
  // directly by the pages, and redirecting to them would be an open redirect.
  const match = DATA_URL.exec(cover);
  if (!match) {
    return new NextResponse('No uploaded cover photo', { status: 404 });
  }

  const bytes = Buffer.from(match[2], 'base64');
  return new NextResponse(bytes, {
    headers: {
      'Content-Type': match[1].toLowerCase(),
      'Content-Length': String(bytes.length),
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      ETag: `"${recipe.updatedAt.getTime()}"`,
      'Content-Security-Policy': "default-src 'none'",
    },
  });
}
