/**
 * @jest-environment node
 */
const mockGetSession = jest.fn();

jest.mock('@/lib/auth-utils', () => ({
  getSession: () => mockGetSession(),
}));

jest.mock('@/lib/prisma', () => {
  const prismaMock = {
    user: { findUnique: jest.fn() },
    follows: { upsert: jest.fn(), deleteMany: jest.fn(), count: jest.fn() },
  };
  return { __esModule: true, default: prismaMock, prisma: prismaMock };
});

import prisma from '@/lib/prisma';
import { POST as follow } from '../user/[id]/follow/route';

interface MockedPrisma {
  user: { findUnique: jest.Mock };
  follows: { upsert: jest.Mock; deleteMany: jest.Mock; count: jest.Mock };
}
const db = prisma as unknown as MockedPrisma;

const params = (id: string) => ({ params: Promise.resolve({ id }) });
const post = (body?: unknown) =>
  new Request('http://localhost/api/user/pearl/follow', {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockGetSession.mockResolvedValue({ user: { id: 'sam' } });
  db.user.findUnique.mockResolvedValue({ id: 'pearl' });
  db.follows.count.mockResolvedValue(3);
});

describe('POST /api/user/[id]/follow', () => {
  it('needs a signed-in cook', async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await follow(post({ following: true }), params('pearl'));
    expect(res.status).toBe(401);
  });

  it('follows idempotently: the same request twice keeps following', async () => {
    for (let i = 0; i < 2; i += 1) {
      const res = await follow(post({ following: true }), params('pearl'));
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ following: true, followers: 3 });
    }
    expect(db.follows.upsert).toHaveBeenCalledTimes(2);
    expect(db.follows.deleteMany).not.toHaveBeenCalled();
  });

  it('unfollows only when asked to', async () => {
    const res = await follow(post({ following: false }), params('pearl'));
    expect(await res.json()).toEqual({ following: false, followers: 3 });
    expect(db.follows.deleteMany).toHaveBeenCalledWith({ where: { followerId: 'sam', followingId: 'pearl' } });
    expect(db.follows.upsert).not.toHaveBeenCalled();
  });

  it('treats an empty body as follow', async () => {
    const res = await follow(post(), params('pearl'));
    expect((await res.json()).following).toBe(true);
  });

  it('returns 404 for a cook who does not exist', async () => {
    db.user.findUnique.mockResolvedValue(null);
    const res = await follow(post({ following: true }), params('nobody'));
    expect(res.status).toBe(404);
    expect(db.follows.upsert).not.toHaveBeenCalled();
  });

  it('refuses to follow yourself and rejects a malformed body', async () => {
    expect((await follow(post({ following: true }), params('sam'))).status).toBe(400);
    expect((await follow(post({ following: 'yes' }), params('pearl'))).status).toBe(400);
  });
});
