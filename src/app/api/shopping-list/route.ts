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

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const subscriptionStatus = await getSubscriptionStatus(session.user.id);
    if (subscriptionStatus !== 'active') {
      return NextResponse.json({ error: 'Pro subscription required' }, { status: 403 });
    }

    const list = await prisma.shoppingList.findFirst({
      where: { userId: session.user.id },
      include: { items: { orderBy: { createdAt: 'asc' } } },
    });

    if (!list) {
      const newList = await prisma.shoppingList.create({
        data: { userId: session.user.id },
        include: { items: true },
      });
      return NextResponse.json(newList);
    }

    return NextResponse.json(list);
  } catch (error) {
    console.error('Shopping list fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch shopping list' }, { status: 500 });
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
    const { ingredientName, quantity, sourceRecipeId } = body as {
      ingredientName: string;
      quantity?: string;
      sourceRecipeId?: string;
    };

    let list = await prisma.shoppingList.findFirst({
      where: { userId: session.user.id },
    });

    if (!list) {
      list = await prisma.shoppingList.create({
        data: { userId: session.user.id },
      });
    }

    const item = await prisma.shoppingListItem.create({
      data: {
        shoppingListId: list.id,
        ingredientName,
        quantity: quantity ?? null,
        sourceRecipeId: sourceRecipeId ?? null,
      },
    });

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('Shopping list add error:', error);
    return NextResponse.json({ error: 'Failed to add item' }, { status: 500 });
  }
}