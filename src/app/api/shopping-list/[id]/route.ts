import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth-utils';
import prisma from '@/lib/prisma';
import { shoppingItemSelect } from '@/lib/server/shopping-list-store';

interface Params {
  params: Promise<{ id: string }>;
}

const patchSchema = z.object({ isChecked: z.boolean() });

/** Finds an item only if it is on the signed-in cook's own list. */
async function findOwnItem(id: string, userId: string) {
  const item = await prisma.shoppingListItem.findUnique({
    where: { id },
    select: { id: true, shoppingList: { select: { userId: true } } },
  });
  return item && item.shoppingList.userId === userId ? item : null;
}

/** PATCH { isChecked }: ticks an item off or back on. */
export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Log in to use the shopping list.' }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Send { "isChecked": true } or false.' }, { status: 400 });

  const { id } = await params;
  if (!(await findOwnItem(id, session.user.id))) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

  try {
    const updated = await prisma.shoppingListItem.update({
      where: { id },
      data: { isChecked: parsed.data.isChecked },
      select: shoppingItemSelect,
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error('Shopping list update error:', error);
    return NextResponse.json({ error: "Couldn't update that item. Try again." }, { status: 500 });
  }
}

/** DELETE: removes an item. Always allowed for your own list, whatever the plan. */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Log in to use the shopping list.' }, { status: 401 });

  const { id } = await params;
  if (!(await findOwnItem(id, session.user.id))) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

  try {
    await prisma.shoppingListItem.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Shopping list delete error:', error);
    return NextResponse.json({ error: "Couldn't remove that item. Try again." }, { status: 500 });
  }
}
