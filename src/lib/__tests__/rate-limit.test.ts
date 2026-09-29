/**
 * @jest-environment node
 */
jest.mock('@/lib/prisma', () => {
  const prismaMock = {
    $queryRaw: jest.fn(),
    rateLimitBucket: { deleteMany: jest.fn().mockResolvedValue({ count: 0 }) },
  };
  return { __esModule: true, default: prismaMock, prisma: prismaMock };
});

import prisma from '@/lib/prisma';
import {
  memoryRateLimit,
  rateLimit,
  rateLimitedResponse,
  rateLimitSubject,
  resetMemoryRateLimits,
} from '../rate-limit';

const db = prisma as unknown as { $queryRaw: jest.Mock; rateLimitBucket: { deleteMany: jest.Mock } };

beforeEach(() => {
  jest.clearAllMocks();
  resetMemoryRateLimits();
});

describe('rateLimit (database)', () => {
  it('allows requests up to the limit and reports what is left', async () => {
    db.$queryRaw.mockResolvedValue([{ count: 3, resetAt: new Date(Date.now() + 30_000) }]);
    const result = await rateLimit('comment:user:sam', 5, 60_000);
    expect(result.success).toBe(true);
    expect(result.remaining).toBe(2);
    expect(result.retryAfterSeconds).toBeGreaterThanOrEqual(29);
    expect(result.retryAfterSeconds).toBeLessThanOrEqual(30);
  });

  it('refuses once the counter passes the limit', async () => {
    db.$queryRaw.mockResolvedValue([{ count: 6, resetAt: new Date(Date.now() + 10_000) }]);
    const result = await rateLimit('comment:user:sam', 5, 60_000);
    expect(result).toMatchObject({ success: false, remaining: 0 });
  });

  it('uses one atomic upsert keyed by the bucket', async () => {
    db.$queryRaw.mockResolvedValue([{ count: 1, resetAt: new Date(Date.now() + 60_000) }]);
    await rateLimit('recipes-create:user:sam', 10, 60_000);
    const [strings, ...values] = db.$queryRaw.mock.calls[0] as [TemplateStringsArray, ...unknown[]];
    const sql = strings.join('?');
    expect(sql).toMatch(/INSERT INTO "rate_limit_bucket"/);
    expect(sql).toMatch(/ON CONFLICT \("key"\) DO UPDATE/);
    expect(values).toEqual(['recipes-create:user:sam', 60_000]);
  });

  it('falls back to the in-memory limiter when the database is down', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    db.$queryRaw.mockRejectedValue(new Error('connection refused'));
    const first = await rateLimit('comment:ip:203.0.113.9', 2, 60_000);
    const second = await rateLimit('comment:ip:203.0.113.9', 2, 60_000);
    const third = await rateLimit('comment:ip:203.0.113.9', 2, 60_000);
    expect([first.success, second.success, third.success]).toEqual([true, true, false]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('memoryRateLimit', () => {
  it('resets after the window', () => {
    expect(memoryRateLimit('k', 1, 1000, 0).success).toBe(true);
    expect(memoryRateLimit('k', 1, 1000, 500).success).toBe(false);
    expect(memoryRateLimit('k', 1, 1000, 1000).success).toBe(true);
  });

  it('keeps separate buckets per key', () => {
    expect(memoryRateLimit('a', 1, 1000, 0).success).toBe(true);
    expect(memoryRateLimit('b', 1, 1000, 0).success).toBe(true);
  });
});

describe('rateLimitSubject', () => {
  const request = (headers: Record<string, string>) => new Request('http://localhost/api', { headers });

  it('counts signed-in requests per user', () => {
    expect(rateLimitSubject(request({ 'x-forwarded-for': '203.0.113.9' }), 'sam')).toBe('user:sam');
  });

  it('uses the entry the nearest proxy added, not ones the client sent', () => {
    expect(rateLimitSubject(request({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2, 203.0.113.9' }))).toBe('ip:203.0.113.9');
    expect(rateLimitSubject(request({ 'x-forwarded-for': '203.0.113.9' }))).toBe('ip:203.0.113.9');
  });

  it('falls back to x-real-ip, then a shared bucket', () => {
    expect(rateLimitSubject(request({ 'x-real-ip': '198.51.100.4' }))).toBe('ip:198.51.100.4');
    expect(rateLimitSubject(request({}))).toBe('ip:unknown');
  });
});

describe('rateLimitedResponse', () => {
  it('is a 429 with Retry-After', async () => {
    const res = rateLimitedResponse({ success: false, remaining: 0, retryAfterSeconds: 42 }, 'Slow down.');
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('42');
    expect(await res.json()).toEqual({ error: 'Slow down.' });
  });
});
