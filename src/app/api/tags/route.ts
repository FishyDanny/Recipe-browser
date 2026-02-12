import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('query');

    if (!query) {
      return NextResponse.json([]);
    }

    const tags = await prisma.tag.findMany({
      where: {
        name: {
          contains: query.toLowerCase(),
        },
      },
      take: 10,
      orderBy: {
        name: 'asc',
      },
    });

    return NextResponse.json(tags);
  } catch (_error) {
    return new NextResponse('Internal Error', { status: 500 });
  }
}
