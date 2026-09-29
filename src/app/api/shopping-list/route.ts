import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth-utils';
import prisma from '@/lib/prisma';
import { canUseFeature, familyPlanRequiredResponse } from '@/lib/server/family-access';
import { aisleFor } from '@/lib/shopping-list';
import { getOrCreateList, shoppingItemSelect } from '@/lib/server/shopping-list-store';

const addSchema = z.object({
  ingredientName: z.string().trim().min(1, 'Type what you need.').max(200),
  quantity: z.string().trim().max(60).nullish(),
});

/** GET: the signed-in cook's shopping list items. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Log in to see your shopping list.' }, { status: 401 });
  if (!(await canUseFeature(session.user.id, 'mergedShoppingList'))) return familyPlanRequiredResponse();

  try {
    const list = await getOrCreateList(session.user.id);
    const items = await prisma.shoppingListItem.findMany({
      where: { shoppingListId: list.id },
      select: shoppingItemSelect,
      orderBy: { createdAt: 'asc' },
    });
    return NextResponse.json({ id: list.id, items });
  } catch (error) {
    console.error('Shopping list fetch error:', error);
    return NextResponse.json({ error: "Couldn't load your shopping list. Try again." }, { status: 500 });
  }
}

/** POST { ingredientName, quantity? }: adds an item by hand. */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Log in to use the shopping list.' }, { status: 401 });
  if (!(await canUseFeature(session.user.id, 'mergedShoppingList'))) return familyPlanRequiredResponse();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 });
  }
  const parsed = addSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check the item and try again.' }, { status: 400 });
  }

  try {
    const list = await getOrCreateList(session.user.id);
    const item = await prisma.shoppingListItem.create({
      data: {
        shoppingListId: list.id,
        ingredientName: parsed.data.ingredientName,
        quantity: parsed.data.quantity || null,
        aisle: aisleFor(parsed.data.ingredientName),
      },
      select: shoppingItemSelect,
    });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('Shopping list add error:', error);
    return NextResponse.json({ error: "Couldn't add that item. Try again." }, { status: 500 });
  }
}
