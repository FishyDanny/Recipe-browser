import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';

interface Params {
  params: Promise<{ code: string }>;
}

export async function GET(req: Request, { params }: Params) {
  try {
    const { code } = await params;

    if (!code) {
      return new NextResponse('Missing code', { status: 400 });
    }

    const recipe = await prisma.recipe.findUnique({
      where: { importCode: code.toUpperCase() },
      select: { id: true }, // We just need the ID to redirect
    });

    if (!recipe) {
      return new NextResponse('Recipe not found', { status: 404 });
    }

    return NextResponse.json({ id: recipe.id });
  } catch (_error) {
    return new NextResponse('Internal Error', { status: 500 });
  }
}
