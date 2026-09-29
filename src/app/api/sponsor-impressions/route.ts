import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { rateLimit, rateLimitedResponse, rateLimitSubject } from '@/lib/rate-limit';

const impressionSchema = z.object({
  recipeId: z.string().min(1).max(64),
  sponsorId: z.string().min(1).max(64),
  type: z.enum(['view', 'click']),
});

/**
 * Records a view or click on a sponsored recipe. The user comes from the
 * session (never the request body), the recipe must really be sponsored by
 * that sponsor, and each IP is rate limited so counts cannot be inflated.
 */
export async function POST(req: NextRequest) {
  const limit = await rateLimit(`sponsor-impression:${rateLimitSubject(req)}`, 30, 60_000);
  if (!limit.success) return rateLimitedResponse(limit, 'Too many requests');

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be JSON' }, { status: 400 });
  }
  const parsed = impressionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'recipeId, sponsorId and type (view or click) are required' }, { status: 400 });
  }
  const { recipeId, sponsorId, type } = parsed.data;

  try {
    const recipe = await prisma.recipe.findUnique({
      where: { id: recipeId },
      select: { isSponsored: true, sponsorId: true },
    });
    if (!recipe || !recipe.isSponsored || recipe.sponsorId !== sponsorId) {
      return NextResponse.json({ error: 'Not a sponsored recipe' }, { status: 404 });
    }

    const session = await getSession();
    await prisma.sponsorImpression.create({
      data: { recipeId, sponsorId, type, userId: session?.user?.id ?? null },
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error('Impression tracking error:', error);
    return NextResponse.json({ error: 'Failed to track impression' }, { status: 500 });
  }
}
