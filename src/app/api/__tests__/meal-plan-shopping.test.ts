/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';

const mockGetSession = jest.fn();
const mockCanUseFeature = jest.fn();

jest.mock('@/lib/auth-utils', () => ({
  getSession: () => mockGetSession(),
}));

jest.mock('@/lib/server/family-access', () => {
  const { NextResponse } = jest.requireActual<typeof import('next/server')>('next/server');
  return {
    canUseFeature: (userId: string, feature: string) => mockCanUseFeature(userId, feature),
    featureUnavailableResponse: () => NextResponse.json({ error: 'Not available' }, { status: 403 }),
  };
});

jest.mock('@/lib/prisma', () => {
  const prismaMock = {
    recipe: { findUnique: jest.fn() },
    mealPlan: { findMany: jest.fn(), create: jest.fn() },
    shoppingList: { findFirst: jest.fn(), create: jest.fn() },
    shoppingListItem: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      createMany: jest.fn(),
      deleteMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  return { __esModule: true, default: prismaMock, prisma: prismaMock };
});

import prisma from '@/lib/prisma';
import { GET as getPlan, POST as addToPlan } from '../meal-plans/route';
import { POST as addItem } from '../shopping-list/route';
import { PATCH as patchItem } from '../shopping-list/[id]/route';
import { POST as fromPlan } from '../shopping-list/from-plan/route';

interface Mocked {
  recipe: { findUnique: jest.Mock };
  mealPlan: { findMany: jest.Mock; create: jest.Mock };
  shoppingList: { findFirst: jest.Mock; create: jest.Mock };
  shoppingListItem: Record<'findMany' | 'findUnique' | 'create' | 'createMany' | 'deleteMany' | 'update' | 'delete', jest.Mock>;
  $transaction: jest.Mock;
}
const db = prisma as unknown as Mocked;

const json = (url: string, body: unknown, method = 'POST') =>
  new NextRequest(url, { method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });

beforeEach(() => {
  jest.clearAllMocks();
  mockGetSession.mockResolvedValue({ user: { id: 'sam' } });
  mockCanUseFeature.mockResolvedValue(true);
  db.shoppingList.findFirst.mockResolvedValue({ id: 'list-1' });
  db.$transaction.mockImplementation(async (fn: (tx: Mocked) => Promise<unknown>) => fn(db));
});

describe('meal plan API', () => {
  it('needs a signed-in cook and the plan gate', async () => {
    mockGetSession.mockResolvedValueOnce(null);
    expect((await getPlan(new NextRequest('http://localhost/api/meal-plans?start=2026-09-28&end=2026-10-04'))).status).toBe(401);

    mockCanUseFeature.mockResolvedValueOnce(false);
    const res = await getPlan(new NextRequest('http://localhost/api/meal-plans?start=2026-09-28&end=2026-10-04'));
    expect(res.status).toBe(403);
    expect(mockCanUseFeature).toHaveBeenCalledWith('sam', 'mealPlan');
  });

  it('returns entries with their day as YYYY-MM-DD, for the cook only', async () => {
    db.mealPlan.findMany.mockResolvedValue([
      {
        id: 'e1',
        date: new Date('2026-09-30T00:00:00.000Z'),
        mealType: 'dinner',
        recipe: { id: 'r1', title: 'Lamb shanks', slug: 'lamb-shanks', servings: 4 },
      },
    ]);
    const res = await getPlan(new NextRequest('http://localhost/api/meal-plans?start=2026-09-28&end=2026-10-04'));
    expect(await res.json()).toEqual([
      { id: 'e1', date: '2026-09-30', mealType: 'dinner', recipe: { id: 'r1', title: 'Lamb shanks', slug: 'lamb-shanks', servings: 4 } },
    ]);
    const where = db.mealPlan.findMany.mock.calls[0][0].where;
    expect(where.userId).toBe('sam');
    expect(where.date.gte.toISOString()).toBe('2026-09-28T00:00:00.000Z');
    expect(where.date.lte.toISOString()).toBe('2026-10-04T00:00:00.000Z');
  });

  it('rejects bad or too-long ranges', async () => {
    expect((await getPlan(new NextRequest('http://localhost/api/meal-plans?start=2026-09-28'))).status).toBe(400);
    expect((await getPlan(new NextRequest('http://localhost/api/meal-plans?start=2026-01-01&end=2026-03-01'))).status).toBe(400);
  });

  it('validates new entries', async () => {
    expect((await addToPlan(json('http://localhost/api/meal-plans', { date: '2026-02-30', mealType: 'dinner', recipeId: 'r1' }))).status).toBe(400);
    expect((await addToPlan(json('http://localhost/api/meal-plans', { date: '2026-09-30', mealType: 'supper', recipeId: 'r1' }))).status).toBe(400);
    db.recipe.findUnique.mockResolvedValue(null);
    expect((await addToPlan(json('http://localhost/api/meal-plans', { date: '2026-09-30', mealType: 'dinner', recipeId: 'nope' }))).status).toBe(404);
  });

  it('stores the day as midnight UTC', async () => {
    db.recipe.findUnique.mockResolvedValue({ id: 'r1' });
    db.mealPlan.create.mockResolvedValue({
      id: 'e2',
      date: new Date('2026-09-30T00:00:00.000Z'),
      mealType: 'lunch',
      recipe: { id: 'r1', title: 'Soup', slug: 'soup', servings: 6 },
    });
    const res = await addToPlan(json('http://localhost/api/meal-plans', { date: '2026-09-30', mealType: 'lunch', recipeId: 'r1' }));
    expect(res.status).toBe(201);
    expect((await res.json()).date).toBe('2026-09-30');
    expect(db.mealPlan.create.mock.calls[0][0].data).toMatchObject({ userId: 'sam', mealType: 'lunch', recipeId: 'r1' });
    expect(db.mealPlan.create.mock.calls[0][0].data.date.toISOString()).toBe('2026-09-30T00:00:00.000Z');
  });

  it('answers 409 when the slot is taken', async () => {
    db.recipe.findUnique.mockResolvedValue({ id: 'r1' });
    db.mealPlan.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', { code: 'P2002', clientVersion: 'test' })
    );
    const res = await addToPlan(json('http://localhost/api/meal-plans', { date: '2026-09-30', mealType: 'dinner', recipeId: 'r1' }));
    expect(res.status).toBe(409);
  });
});

describe('shopping list API', () => {
  it('adds an item by hand with a guessed aisle', async () => {
    db.shoppingListItem.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: 'i1', ...data }));
    const res = await addItem(json('http://localhost/api/shopping-list', { ingredientName: '  Carrots ' }));
    expect(res.status).toBe(201);
    expect(db.shoppingListItem.create.mock.calls[0][0].data).toMatchObject({
      shoppingListId: 'list-1',
      ingredientName: 'Carrots',
      aisle: 'Fruit and veg',
      quantity: null,
    });
    expect((await addItem(json('http://localhost/api/shopping-list', { ingredientName: '' }))).status).toBe(400);
  });

  it('only ticks items on your own list, with a boolean', async () => {
    db.shoppingListItem.findUnique.mockResolvedValue({ id: 'i1', shoppingList: { userId: 'someone-else' } });
    const params = { params: Promise.resolve({ id: 'i1' }) };
    expect((await patchItem(json('http://localhost/api/shopping-list/i1', { isChecked: true }, 'PATCH'), params)).status).toBe(404);
    expect((await patchItem(json('http://localhost/api/shopping-list/i1', { isChecked: 'yes' }, 'PATCH'), params)).status).toBe(400);
    expect(db.shoppingListItem.update).not.toHaveBeenCalled();
  });

  it('fills the list from the plan, replacing its own unticked items and skipping ticked ones', async () => {
    db.mealPlan.findMany.mockResolvedValue([
      {
        recipe: {
          id: 'r1',
          measureSystem: 'metric',
          ingredients: JSON.stringify([
            { name: 'carrot', quantity: '2' },
            { name: 'plain flour', quantity: '100', unit: 'g' },
          ]),
        },
      },
      {
        recipe: {
          id: 'r2',
          measureSystem: 'metric',
          ingredients: JSON.stringify([{ name: 'carrot', quantity: '1' }]),
        },
      },
    ]);
    // Flour was bought already.
    db.shoppingListItem.findMany
      .mockResolvedValueOnce([{ mergeKey: 'plain flour|g|metric' }])
      .mockResolvedValueOnce([{ id: 'new', ingredientName: 'carrot', quantity: '3', isChecked: false, aisle: 'Fruit and veg' }]);

    const res = await fromPlan(json('http://localhost/api/shopping-list/from-plan', { start: '2026-09-28', end: '2026-10-04' }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ plannedMeals: 2, added: 1 });

    expect(db.shoppingListItem.deleteMany).toHaveBeenCalledWith({
      where: { shoppingListId: 'list-1', isChecked: false, mergeKey: { not: null } },
    });
    expect(db.shoppingListItem.createMany.mock.calls[0][0].data).toEqual([
      {
        shoppingListId: 'list-1',
        ingredientName: 'carrot',
        quantity: '3',
        aisle: 'Fruit and veg',
        mergeKey: 'carrot||metric',
        sourceRecipeId: null,
      },
    ]);
  });

  it('checks the plan gate for the shopping list', async () => {
    mockCanUseFeature.mockResolvedValue(false);
    const res = await fromPlan(json('http://localhost/api/shopping-list/from-plan', { start: '2026-09-28', end: '2026-10-04' }));
    expect(res.status).toBe(403);
    expect(mockCanUseFeature).toHaveBeenCalledWith('sam', 'mergedShoppingList');
  });
});
