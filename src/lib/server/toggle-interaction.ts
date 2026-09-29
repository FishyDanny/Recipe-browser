import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const toggleBodySchema = z.object({ active: z.boolean() });

export type InteractionKind = 'like' | 'favorite';

/**
 * Sets a like or a save to the state the client asked for and returns the
 * real count. Setting a state that already holds is a no-op, so repeated or
 * stale requests cannot flip it back.
 */
export async function setInteraction(req: Request, recipeId: string, kind: InteractionKind) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Log in to do that.' }, { status: 401 });
  }

  let active = true;
  const text = await req.text();
  if (text.trim()) {
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 });
    }
    const parsed = toggleBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Send { "active": true } or { "active": false }.' }, { status: 400 });
    }
    active = parsed.data.active;
  }

  const recipe = await prisma.recipe.findUnique({ where: { id: recipeId }, select: { id: true } });
  if (!recipe) {
    return NextResponse.json({ error: 'Recipe not found.' }, { status: 404 });
  }

  const userId = session.user.id;
  const key = { userId_recipeId: { userId, recipeId } };

  try {
    if (kind === 'like') {
      if (active) {
        await prisma.like.upsert({ where: key, update: {}, create: { userId, recipeId } });
      } else {
        await prisma.like.deleteMany({ where: { userId, recipeId } });
      }
    } else if (active) {
      await prisma.favorite.upsert({ where: key, update: {}, create: { userId, recipeId } });
    } else {
      await prisma.favorite.deleteMany({ where: { userId, recipeId } });
    }

    const count =
      kind === 'like'
        ? await prisma.like.count({ where: { recipeId } })
        : await prisma.favorite.count({ where: { recipeId } });

    revalidateTag('recipes', 'max');
    revalidateTag('homepage', 'max');
    return NextResponse.json({ active, count });
  } catch (error) {
    console.error(`Failed to set ${kind}:`, error);
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 });
  }
}
