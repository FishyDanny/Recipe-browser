import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { recipeId, sponsorId, type, userId } = body as {
      recipeId: string;
      sponsorId: string;
      type: 'view' | 'click';
      userId?: string;
    };

    await prisma.sponsorImpression.create({
      data: {
        recipeId,
        sponsorId,
        type,
        userId: userId ?? null,
      },
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error('Impression tracking error:', error);
    return NextResponse.json({ error: 'Failed to track impression' }, { status: 500 });
  }
}