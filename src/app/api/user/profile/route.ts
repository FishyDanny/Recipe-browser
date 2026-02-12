import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { NextResponse } from 'next/server';

export async function PUT(req: Request) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const { bio, isPublicSaved, image } = await req.json();

  try {
    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        bio,
        isPublicSaved,
        image,
      },
    });
    return NextResponse.json(user);
  } catch (_error) {
    return new NextResponse('Internal Error', { status: 500 });
  }
}
