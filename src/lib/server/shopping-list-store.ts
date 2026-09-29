import prisma from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

/** The fields the shopping list screen needs for each item. */
export const shoppingItemSelect = {
  id: true,
  ingredientName: true,
  quantity: true,
  isChecked: true,
  aisle: true,
  sourceRecipeId: true,
} satisfies Prisma.ShoppingListItemSelect;

/** The cook's one shopping list, created on first use. */
export async function getOrCreateList(userId: string): Promise<{ id: string }> {
  const existing = await prisma.shoppingList.findFirst({ where: { userId }, select: { id: true } });
  return existing ?? prisma.shoppingList.create({ data: { userId }, select: { id: true } });
}
