import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { sanitizeImageSrc } from '@/lib/recipeDataSafety';
import { NextResponse } from 'next/server';
import { z } from 'zod';

/** A cropped 256 px JPEG is about 20 to 40 KB; this leaves generous room. */
const MAX_AVATAR_LENGTH = 200_000;

const profileSchema = z.object({
  bio: z.string().max(500).optional(),
  isPublicSaved: z.boolean().optional(),
  image: z
    .string()
    .max(MAX_AVATAR_LENGTH, 'That profile photo is too large. Crop it again or pick a smaller one.')
    .optional()
    .nullable(),
});

export async function PUT(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Log in to edit your profile.' }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 });
  }
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check your profile and try again.' }, { status: 400 });
  }
  const { bio, isPublicSaved, image } = parsed.data;
  const cleanImage = image ? sanitizeImageSrc(image) : null;
  if (image && !cleanImage) {
    return NextResponse.json({ error: 'Profile photos must be an upload or an https address.' }, { status: 400 });
  }

  try {
    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: { bio, isPublicSaved, image: cleanImage },
      select: { id: true, name: true, bio: true, image: true, isPublicSaved: true },
    });
    return NextResponse.json(user);
  } catch {
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 });
  }
}
