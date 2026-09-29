import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { NextResponse } from 'next/server';
import { z } from 'zod';

interface Params {
  params: Promise<{ id: string }>;
}

const followBodySchema = z.object({ following: z.boolean() });

/**
 * Body: { "following": boolean }. Sets the follow to the wanted state and
 * returns the real follower count. Repeating a request changes nothing, so a
 * stale page cannot unfollow someone by accident. An empty body follows.
 */
export async function POST(req: Request, { params }: Params) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Log in to follow cooks.' }, { status: 401 });

  const { id: targetUserId } = await params;
  const currentUserId = session.user.id;

  if (targetUserId === currentUserId) {
    return NextResponse.json({ error: "You can't follow yourself." }, { status: 400 });
  }

  let following = true;
  const text = await req.text();
  if (text.trim()) {
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 });
    }
    const parsed = followBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Send { "following": true } or { "following": false }.' }, { status: 400 });
    }
    following = parsed.data.following;
  }

  const target = await prisma.user.findUnique({ where: { id: targetUserId }, select: { id: true } });
  if (!target) return NextResponse.json({ error: 'Cook not found.' }, { status: 404 });

  const key = { followerId_followingId: { followerId: currentUserId, followingId: targetUserId } };
  try {
    if (following) {
      await prisma.follows.upsert({
        where: key,
        update: {},
        create: { followerId: currentUserId, followingId: targetUserId },
      });
    } else {
      await prisma.follows.deleteMany({ where: { followerId: currentUserId, followingId: targetUserId } });
    }
    const followers = await prisma.follows.count({ where: { followingId: targetUserId } });
    return NextResponse.json({ following, followers });
  } catch (error) {
    console.error('Failed to set follow:', error);
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 });
  }
}
