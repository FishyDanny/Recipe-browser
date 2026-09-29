import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { getSession } from '@/lib/auth-utils';
import prisma from '@/lib/prisma';
import { canUseFeature, familyPlanRequiredResponse } from '@/lib/server/family-access';
import { dateKeyToUtcDate, isDateKey, isValidPlanRange, utcDateToKey } from '@/lib/meal-plan';

const entrySelect = {
  id: true,
  date: true,
  mealType: true,
  recipe: { select: { id: true, title: true, slug: true, servings: true } },
} satisfies Prisma.MealPlanSelect;

type EntryRow = Prisma.MealPlanGetPayload<{ select: typeof entrySelect }>;

/** A plan entry with its day as YYYY-MM-DD, so the browser never shifts it by a time zone. */
function toEntry(row: EntryRow) {
  return { id: row.id, date: utcDateToKey(row.date), mealType: row.mealType, recipe: row.recipe };
}

const createSchema = z.object({
  date: z.string().refine(isDateKey, 'Pick a day.'),
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  recipeId: z.string().min(1).max(64),
});

/** GET ?start=YYYY-MM-DD&end=YYYY-MM-DD: the signed-in cook's plan for up to 31 days. */
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Log in to see your meal plan.' }, { status: 401 });
  if (!(await canUseFeature(session.user.id, 'mealPlan'))) return familyPlanRequiredResponse();

  const start = req.nextUrl.searchParams.get('start') ?? '';
  const end = req.nextUrl.searchParams.get('end') ?? '';
  if (!isValidPlanRange(start, end)) {
    return NextResponse.json({ error: 'Send start and end dates (YYYY-MM-DD), at most 31 days apart.' }, { status: 400 });
  }

  try {
    const rows = await prisma.mealPlan.findMany({
      where: { userId: session.user.id, date: { gte: dateKeyToUtcDate(start), lte: dateKeyToUtcDate(end) } },
      select: entrySelect,
      orderBy: [{ date: 'asc' }, { mealType: 'asc' }],
    });
    return NextResponse.json(rows.map(toEntry));
  } catch (error) {
    console.error('Meal plan fetch error:', error);
    return NextResponse.json({ error: "Couldn't load your meal plan. Try again." }, { status: 500 });
  }
}

/** POST { date, mealType, recipeId }: puts a recipe in an empty slot. */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Log in to plan meals.' }, { status: 401 });
  if (!(await canUseFeature(session.user.id, 'mealPlan'))) return familyPlanRequiredResponse();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 });
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check the meal and try again.' }, { status: 400 });
  }
  const { date, mealType, recipeId } = parsed.data;

  const recipe = await prisma.recipe.findUnique({ where: { id: recipeId }, select: { id: true } });
  if (!recipe) return NextResponse.json({ error: 'Recipe not found.' }, { status: 404 });

  try {
    const row = await prisma.mealPlan.create({
      data: { userId: session.user.id, date: dateKeyToUtcDate(date), mealType, recipeId },
      select: entrySelect,
    });
    return NextResponse.json(toEntry(row), { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'That meal already has a recipe. Remove it first.' }, { status: 409 });
    }
    console.error('Meal plan create error:', error);
    return NextResponse.json({ error: "Couldn't add that meal. Try again." }, { status: 500 });
  }
}
