/**
 * @jest-environment node
 */
jest.mock('@/lib/prisma', () => {
  const model = () => ({
    findUnique: jest.fn(),
    findMany: jest.fn().mockResolvedValue([]),
    count: jest.fn(),
    delete: jest.fn(),
    deleteMany: jest.fn(),
    updateMany: jest.fn(),
  });
  const prismaMock = {
    user: model(),
    recipe: model(),
    comment: model(),
    rating: model(),
    like: model(),
    favorite: model(),
    follows: model(),
    mealPlan: model(),
    shoppingListItem: model(),
    sponsorImpression: model(),
    verification: model(),
    $transaction: jest.fn(),
  };
  return { __esModule: true, default: prismaMock, prisma: prismaMock };
});

import prisma from '@/lib/prisma';
import { buildAccountExport, deleteAccount, exportFileName } from '../account';

interface MockModel {
  findUnique: jest.Mock;
  findMany: jest.Mock;
  count: jest.Mock;
  delete: jest.Mock;
  deleteMany: jest.Mock;
  updateMany: jest.Mock;
}
type MockPrisma = Record<
  'user' | 'recipe' | 'comment' | 'rating' | 'like' | 'favorite' | 'follows' | 'mealPlan' | 'shoppingListItem' | 'sponsorImpression' | 'verification',
  MockModel
> & { $transaction: jest.Mock };
const db = prisma as unknown as MockPrisma;

const created = new Date('2026-09-01T00:00:00.000Z');

beforeEach(() => {
  jest.clearAllMocks();
  for (const model of Object.values(db)) {
    if (typeof model === 'object' && 'findMany' in model) model.findMany.mockResolvedValue([]);
  }
});

describe('buildAccountExport', () => {
  it('returns null for an unknown account', async () => {
    db.user.findUnique.mockResolvedValue(null);
    expect(await buildAccountExport('missing')).toBeNull();
  });

  it('never selects password, session or token fields', async () => {
    db.user.findUnique.mockResolvedValue(null);
    await buildAccountExport('sam');
    const { select } = db.user.findUnique.mock.calls[0][0] as { select: Record<string, boolean> };
    for (const field of ['password', 'sessions', 'accounts', 'stripeCustomerId', 'role']) {
      expect(select).not.toHaveProperty(field);
    }
  });

  it('exports recipes with parsed content, and the cook activity', async () => {
    db.user.findUnique.mockResolvedValue({
      id: 'sam',
      name: 'Sam',
      email: 'sam@example.com',
      emailVerified: true,
      image: null,
      bio: null,
      isPublicSaved: true,
      xp: 10,
      subscriptionStatus: 'free',
      createdAt: created,
    });
    db.recipe.findMany.mockResolvedValue([
      {
        id: 'r1',
        slug: 'scones',
        title: 'Scones',
        description: 'Light',
        prepTime: 10,
        cookTime: 12,
        servings: 8,
        difficulty: 'Easy',
        measureSystem: 'metric',
        ingredients: JSON.stringify([{ name: 'flour', quantity: '3', unit: 'cup' }]),
        instructions: JSON.stringify([{ text: 'Mix' }]),
        photos: null,
        story: '<p>Nan</p>',
        faqs: null,
        tags: [{ name: 'baking' }],
        importCode: 'SCONES12',
        parentRecipe: { slug: 'nans-scones' },
        remixNote: 'More butter',
        createdAt: created,
        updatedAt: created,
      },
    ]);
    db.follows.findMany
      .mockResolvedValueOnce([{ following: { id: 'pearl', name: 'Nan Pearl' } }])
      .mockResolvedValueOnce([{ follower: { id: 'kate', name: 'Kate' } }]);
    db.mealPlan.findMany.mockResolvedValue([
      { date: new Date('2026-09-30T00:00:00.000Z'), mealType: 'dinner', recipe: { slug: 'scones' } },
    ]);

    const data = await buildAccountExport('sam', new Date('2026-09-30T05:00:00.000Z'));
    expect(data?.profile.email).toBe('sam@example.com');
    expect(data?.recipes[0]).toMatchObject({
      slug: 'scones',
      ingredients: [{ name: 'flour', quantity: '3', unit: 'cup' }],
      instructions: [{ text: 'Mix' }],
      tags: ['baking'],
      remixOf: 'nans-scones',
    });
    expect(data?.following).toEqual([{ id: 'pearl', name: 'Nan Pearl' }]);
    expect(data?.followers).toEqual([{ id: 'kate', name: 'Kate' }]);
    expect(data?.mealPlan).toEqual([{ date: '2026-09-30', mealType: 'dinner', recipeSlug: 'scones' }]);
    // The notes line tells the cook passwords are left out; nothing else may mention them.
    expect(JSON.stringify({ ...data, notes: '' })).not.toMatch(/password|token/i);
  });

  it('names the file after the date', () => {
    expect(exportFileName(new Date('2026-09-30T05:00:00.000Z'))).toBe('recipebrowser-data-2026-09-30.json');
  });
});

describe('deleteAccount', () => {
  it('removes follows and tokens before deleting the user, inside one transaction', async () => {
    const order: string[] = [];
    const tx = {
      recipe: { count: jest.fn().mockResolvedValue(3) },
      follows: { deleteMany: jest.fn(async () => order.push('follows')) },
      sponsorImpression: { updateMany: jest.fn(async () => order.push('impressions')) },
      verification: { deleteMany: jest.fn(async () => order.push('verification')) },
      user: { delete: jest.fn(async () => order.push('user')) },
    };
    db.$transaction.mockImplementation(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx));

    const summary = await deleteAccount('sam', 'sam@example.com');

    expect(summary).toEqual({ recipes: 3 });
    expect(order).toEqual(['follows', 'impressions', 'verification', 'user']);
    expect(tx.follows.deleteMany).toHaveBeenCalledWith({ where: { OR: [{ followerId: 'sam' }, { followingId: 'sam' }] } });
    expect(tx.sponsorImpression.updateMany).toHaveBeenCalledWith({ where: { userId: 'sam' }, data: { userId: null } });
    expect(tx.user.delete).toHaveBeenCalledWith({ where: { id: 'sam' } });
  });
});
