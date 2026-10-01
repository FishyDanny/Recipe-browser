import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth-utils';
import prisma from '@/lib/prisma';
import { canUseFeature, featureUnavailableResponse } from '@/lib/server/family-access';
import { getOrCreateList, shoppingItemSelect } from '@/lib/server/shopping-list-store';
import { dateKeyToUtcDate, isValidPlanRange } from '@/lib/meal-plan';
import { parseRecipeIngredients } from '@/lib/recipeDataSafety';
import { buildShoppingList } from '@/lib/shopping-list';

const bodySchema = z.object({ start: z.string(), end: z.string() });

/**
 * POST { start, end }: fills the shopping list from the meal plan for those
 * days. Items it added last time and that are not ticked off are replaced,
 * so pressing it again after changing the plan does not double anything.
 * Items already ticked off are left alone and not added again, and items
 * the cook typed in by hand are never touched.
 */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Log in to use the shopping list.' }, { status: 401 });
  const userId = session.user.id;
  if (!(await canUseFeature(userId, 'mergedShoppingList'))) return featureUnavailableResponse();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success || !isValidPlanRange(parsed.data.start, parsed.data.end)) {
    return NextResponse.json({ error: 'Send start and end dates (YYYY-MM-DD), at most 31 days apart.' }, { status: 400 });
  }
  const { start, end } = parsed.data;

  try {
    const entries = await prisma.mealPlan.findMany({
      where: { userId, date: { gte: dateKeyToUtcDate(start), lte: dateKeyToUtcDate(end) } },
      select: { recipe: { select: { id: true, ingredients: true, measureSystem: true } } },
      orderBy: [{ date: 'asc' }, { mealType: 'asc' }],
    });
    const merged = buildShoppingList(
      entries.map(({ recipe }) => ({
        recipeId: recipe.id,
        measureSystem: recipe.measureSystem,
        ingredients: parseRecipeIngredients(recipe.ingredients),
      }))
    );

    const list = await getOrCreateList(userId);
    const result = await prisma.$transaction(async (tx) => {
      await tx.shoppingListItem.deleteMany({
        where: { shoppingListId: list.id, isChecked: false, mergeKey: { not: null } },
      });
      const ticked = await tx.shoppingListItem.findMany({
        where: { shoppingListId: list.id, isChecked: true, mergeKey: { not: null } },
        select: { mergeKey: true },
      });
      const tickedKeys = new Set(ticked.map((item) => item.mergeKey));
      const toAdd = merged.filter((item) => !tickedKeys.has(item.mergeKey));
      if (toAdd.length > 0) {
        await tx.shoppingListItem.createMany({
          data: toAdd.map((item) => ({
            shoppingListId: list.id,
            ingredientName: item.ingredientName,
            quantity: item.quantity,
            aisle: item.aisle,
            mergeKey: item.mergeKey,
            sourceRecipeId: item.sourceRecipeIds.length === 1 ? item.sourceRecipeIds[0] : null,
          })),
        });
      }
      const items = await tx.shoppingListItem.findMany({
        where: { shoppingListId: list.id },
        select: shoppingItemSelect,
        orderBy: { createdAt: 'asc' },
      });
      return { added: toAdd.length, items };
    });

    return NextResponse.json({ plannedMeals: entries.length, added: result.added, items: result.items });
  } catch (error) {
    console.error('Shopping list from plan error:', error);
    return NextResponse.json({ error: "Couldn't build the list from your plan. Try again." }, { status: 500 });
  }
}
