import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth-utils';
import prisma from '@/lib/prisma';

async function getSubscriptionStatus(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { subscriptionStatus: true },
  });
  return user?.subscriptionStatus ?? 'free';
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const subscriptionStatus = await getSubscriptionStatus(session.user.id);
    if (subscriptionStatus !== 'active') {
      return NextResponse.json({ error: 'Pro subscription required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const start = searchParams.get('start');
    const end = searchParams.get('end');

    if (!start || !end) {
      return NextResponse.json({ error: 'Start and end dates required' }, { status: 400 });
    }

    const plans = await prisma.mealPlan.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: new Date(start),
          lte: new Date(end),
        },
      },
      include: {
        recipe: { select: { id: true, title: true, slug: true, photos: true } },
      },
      orderBy: { date: 'asc' },
    });

    return NextResponse.json(plans);
  } catch (error) {
    console.error('Meal plans fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch meal plans' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const subscriptionStatus = await getSubscriptionStatus(session.user.id);
    if (subscriptionStatus !== 'active') {
      return NextResponse.json({ error: 'Pro subscription required' }, { status: 403 });
    }

    const body = await req.json();
    const { date, mealType, recipeId } = body as {
      date: string;
      mealType: string;
      recipeId: string;
    };

    const plan = await prisma.mealPlan.create({
      data: {
        userId: session.user.id,
        date: new Date(date),
        mealType: mealType as 'breakfast' | 'lunch' | 'dinner' | 'snack',
        recipeId,
      },
      include: {
        recipe: { select: { id: true, title: true, slug: true, photos: true } },
      },
    });

    return NextResponse.json(plan, { status: 201 });
  } catch (error) {
    console.error('Meal plan create error:', error);
    return NextResponse.json({ error: 'Failed to create meal plan' }, { status: 500 });
  }
}