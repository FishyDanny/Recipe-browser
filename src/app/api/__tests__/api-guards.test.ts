/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

const mockGetSession = jest.fn();

jest.mock('@/lib/auth-utils', () => ({
  getSession: () => mockGetSession(),
}));

// bad-words ships ES modules that Jest does not transform; its word list is not what these tests check.
jest.mock('@/lib/moderation', () => ({
  isProfane: (text: string) => text.includes('rude'),
}));

// nanoid is ESM-only; the service test covers code generation.
jest.mock('nanoid', () => ({ customAlphabet: () => () => 'ABC12345' }));

jest.mock('next/cache', () => ({
  revalidateTag: jest.fn(),
  revalidatePath: jest.fn(),
  unstable_cache: <T,>(fn: T) => fn,
}));

jest.mock('@/lib/prisma', () => {
  const prismaMock = {
    recipe: { findUnique: jest.fn(), update: jest.fn() },
    like: { upsert: jest.fn(), deleteMany: jest.fn(), count: jest.fn() },
    favorite: { upsert: jest.fn(), deleteMany: jest.fn(), count: jest.fn() },
    rating: { upsert: jest.fn(), deleteMany: jest.fn() },
    comment: { create: jest.fn() },
    sponsorImpression: { create: jest.fn() },
    user: { findUnique: jest.fn() },
    // The rate limiter's upsert: always the first request in its window.
    $queryRaw: jest.fn(async () => [{ count: 1, resetAt: new Date(Date.now() + 60_000) }]),
    rateLimitBucket: { deleteMany: jest.fn().mockResolvedValue({ count: 0 }) },
  };
  return { __esModule: true, default: prismaMock, prisma: prismaMock };
});

import prisma from '@/lib/prisma';
import { POST as checkout } from '../stripe/checkout/route';
import { POST as webhook } from '../stripe/webhook/route';
import { POST as like } from '../recipes/[id]/like/route';
import { POST as comment } from '../recipes/[id]/comments/route';
import { POST as rate } from '../recipes/[id]/rating/route';
import { PUT as updateRecipe } from '../recipes/[id]/route';
import { POST as impression } from '../sponsor-impressions/route';

type MockedPrisma = {
  recipe: { findUnique: jest.Mock; update: jest.Mock };
  like: { upsert: jest.Mock; deleteMany: jest.Mock; count: jest.Mock };
  rating: { upsert: jest.Mock; deleteMany: jest.Mock };
  comment: { create: jest.Mock };
  sponsorImpression: { create: jest.Mock };
};
const db = prisma as unknown as MockedPrisma;

const params = (id: string) => ({ params: Promise.resolve({ id }) });
const jsonRequest = (url: string, body: unknown, method = 'POST') =>
  new NextRequest(url, { method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });

const signedIn = { user: { id: 'user-1', name: 'Sam' } };

beforeEach(() => {
  jest.clearAllMocks();
  mockGetSession.mockResolvedValue(signedIn);
});

describe('payments are off', () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  it('returns 503 from checkout and webhook without a Stripe key', async () => {
    delete process.env.STRIPE_SECRET_KEY;
    const res = await checkout(jsonRequest('http://localhost/api/stripe/checkout', { planKey: 'family', billing: 'monthly' }));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/Payments aren't switched on yet/);

    const hook = await webhook(new NextRequest('http://localhost/api/stripe/webhook', { method: 'POST', body: '{}' }));
    expect(hook.status).toBe(503);
  });

  it('stays off even with a key unless PAYMENTS_ENABLED is true', async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_not_a_real_key';
    delete process.env.PAYMENTS_ENABLED;
    const res = await checkout(jsonRequest('http://localhost/api/stripe/checkout', { planKey: 'family', billing: 'monthly' }));
    expect(res.status).toBe(503);
  });
});

describe('likes are idempotent', () => {
  beforeEach(() => {
    db.recipe.findUnique.mockResolvedValue({ id: 'recipe-1' });
    db.like.count.mockResolvedValue(3);
  });

  it('liking twice keeps the like instead of toggling it off', async () => {
    for (let i = 0; i < 2; i += 1) {
      const res = await like(jsonRequest('http://localhost/api/recipes/recipe-1/like', { active: true }), params('recipe-1'));
      expect(await res.json()).toEqual({ active: true, count: 3 });
    }
    expect(db.like.upsert).toHaveBeenCalledTimes(2);
    expect(db.like.deleteMany).not.toHaveBeenCalled();
  });

  it('unlikes only when asked', async () => {
    const res = await like(jsonRequest('http://localhost/api/recipes/recipe-1/like', { active: false }), params('recipe-1'));
    expect(res.status).toBe(200);
    expect(db.like.deleteMany).toHaveBeenCalledWith({ where: { userId: 'user-1', recipeId: 'recipe-1' } });
  });

  it('rejects signed-out users, bad bodies and unknown recipes', async () => {
    mockGetSession.mockResolvedValueOnce(null);
    expect((await like(jsonRequest('http://localhost/x', { active: true }), params('recipe-1'))).status).toBe(401);

    expect((await like(jsonRequest('http://localhost/x', { active: 'yes' }), params('recipe-1'))).status).toBe(400);

    db.recipe.findUnique.mockResolvedValueOnce(null);
    expect((await like(jsonRequest('http://localhost/x', { active: true }), params('nans-lamb-shanks'))).status).toBe(404);
  });
});

describe('ratings stay between 1 and 5', () => {
  beforeEach(() => {
    db.recipe.findUnique.mockResolvedValue({ id: 'recipe-1' });
  });

  it('rejects a rating of 99 sent with a comment', async () => {
    const res = await comment(jsonRequest('http://localhost/x', { content: 'Yum', rating: 99 }), params('recipe-1'));
    expect(res.status).toBe(400);
    expect(db.rating.upsert).not.toHaveBeenCalled();
    expect(db.comment.create).not.toHaveBeenCalled();
  });

  it('rejects 0 and fractions on the rating route', async () => {
    expect((await rate(jsonRequest('http://localhost/x', { rating: 0 }), params('recipe-1'))).status).toBe(400);
    expect((await rate(jsonRequest('http://localhost/x', { rating: 4.5 }), params('recipe-1'))).status).toBe(400);
  });

  it('accepts a whole-number rating', async () => {
    const res = await rate(jsonRequest('http://localhost/x', { rating: 4 }), params('recipe-1'));
    expect(res.status).toBe(200);
    expect(db.rating.upsert).toHaveBeenCalledWith(expect.objectContaining({ update: { value: 4 } }));
  });
});

describe('editing a recipe is validated', () => {
  const validRecipe = {
    title: 'Pumpkin soup',
    servings: 4,
    ingredients: [{ name: 'pumpkin', quantity: '1', unit: 'kg' }],
    instructions: [{ text: 'Roast it.' }],
  };

  it('only lets the author edit', async () => {
    db.recipe.findUnique.mockResolvedValue({ id: 'recipe-1', authorId: 'someone-else' });
    const res = await updateRecipe(jsonRequest('http://localhost/x', validRecipe, 'PUT'), params('recipe-1'));
    expect(res.status).toBe(403);
  });

  it('rejects oversized photos', async () => {
    db.recipe.findUnique.mockResolvedValue({ id: 'recipe-1', authorId: 'user-1' });
    const hugePhoto = 'data:image/jpeg;base64,' + 'A'.repeat(1_600_000);
    const res = await updateRecipe(
      jsonRequest('http://localhost/x', { ...validRecipe, photos: [hugePhoto] }, 'PUT'),
      params('recipe-1')
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/too large/);
    expect(db.recipe.update).not.toHaveBeenCalled();
  });
});

describe('sponsor impressions', () => {
  it('ignores a client-supplied user id and uses the session', async () => {
    db.recipe.findUnique.mockResolvedValue({ isSponsored: true, sponsorId: 'sponsor-1' });
    const res = await impression(
      jsonRequest('http://localhost/x', { recipeId: 'recipe-1', sponsorId: 'sponsor-1', type: 'view', userId: 'forged' })
    );
    expect(res.status).toBe(201);
    expect(db.sponsorImpression.create).toHaveBeenCalledWith({
      data: { recipeId: 'recipe-1', sponsorId: 'sponsor-1', type: 'view', userId: 'user-1' },
    });
  });

  it('refuses impressions for recipes that are not sponsored by that sponsor', async () => {
    db.recipe.findUnique.mockResolvedValue({ isSponsored: false, sponsorId: null });
    const res = await impression(jsonRequest('http://localhost/x', { recipeId: 'recipe-1', sponsorId: 'sponsor-1', type: 'click' }));
    expect(res.status).toBe(404);
    expect(db.sponsorImpression.create).not.toHaveBeenCalled();
  });

  it('rejects malformed bodies', async () => {
    const res = await impression(jsonRequest('http://localhost/x', { recipeId: 'recipe-1', type: 'hover' }));
    expect(res.status).toBe(400);
  });
});
