import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth-utils';
import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

interface Params {
  params: Promise<{ id: string; commentId: string }>;
}

export async function DELETE(req: Request, { params }: Params) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const { commentId } = await params;

  try {
    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
    });

    if (!comment) return new NextResponse('Not Found', { status: 404 });

    if (comment.authorId !== session.user.id) {
      return new NextResponse('Forbidden', { status: 403 });
    }

    await prisma.comment.delete({
      where: { id: commentId },
    });

    revalidateTag('recipes', 'max');
    revalidateTag('homepage', 'max');
    return NextResponse.json({ success: true });
  } catch (_error) {
    return new NextResponse('Internal Error', { status: 500 });
  }
}
