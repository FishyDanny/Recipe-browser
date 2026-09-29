/**
 * @jest-environment node
 */
const mockGetSession = jest.fn();
const mockVerifyPassword = jest.fn();
const mockDeleteAccount = jest.fn();
const mockBuildExport = jest.fn();

jest.mock('@/lib/auth-utils', () => ({
  getSession: () => mockGetSession(),
}));

jest.mock('@/lib/auth', () => ({
  auth: { api: { verifyPassword: (args: unknown) => mockVerifyPassword(args) } },
}));

jest.mock('next/headers', () => ({
  headers: async () => new Headers(),
}));

jest.mock('next/cache', () => ({
  revalidateTag: jest.fn(),
}));

// The rate limiter's database upsert, emulated with a counter per key.
jest.mock('@/lib/prisma', () => {
  const counts = new Map<string, number>();
  const prismaMock = {
    $queryRaw: jest.fn(async (_sql: TemplateStringsArray, key: string) => {
      const count = (counts.get(key) ?? 0) + 1;
      counts.set(key, count);
      return [{ count, resetAt: new Date(Date.now() + 60_000) }];
    }),
    rateLimitBucket: { deleteMany: jest.fn().mockResolvedValue({ count: 0 }) },
  };
  return { __esModule: true, default: prismaMock, prisma: prismaMock };
});

jest.mock('@/lib/server/account', () => ({
  deleteAccount: (userId: string, email: string) => mockDeleteAccount(userId, email),
  buildAccountExport: (userId: string) => mockBuildExport(userId),
  exportFileName: () => 'recipebrowser-data-2026-09-30.json',
}));

import { POST as deleteRoute } from '../account/delete/route';
import { GET as exportRoute } from '../account/export/route';

let userCounter = 0;
const post = (body: unknown) =>
  new Request('http://localhost/api/account/delete', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });

beforeEach(() => {
  jest.clearAllMocks();
  // A fresh user each test, so the per-user attempt limit never carries over.
  userCounter += 1;
  mockGetSession.mockResolvedValue({ user: { id: `user-${userCounter}`, email: 'sam@example.com' } });
});

describe('POST /api/account/delete', () => {
  it('needs a signed-in cook', async () => {
    mockGetSession.mockResolvedValue(null);
    expect((await deleteRoute(post({ password: 'x' }))).status).toBe(401);
  });

  it('needs a password', async () => {
    expect((await deleteRoute(post({}))).status).toBe(400);
    expect(mockDeleteAccount).not.toHaveBeenCalled();
  });

  it('refuses a wrong password and deletes nothing', async () => {
    mockVerifyPassword.mockRejectedValue(new Error('INVALID_PASSWORD'));
    const res = await deleteRoute(post({ password: 'wrong' }));
    expect(res.status).toBe(403);
    expect(mockDeleteAccount).not.toHaveBeenCalled();
  });

  it('deletes the account and clears the session cookies', async () => {
    mockVerifyPassword.mockResolvedValue({ status: true });
    mockDeleteAccount.mockResolvedValue({ recipes: 2 });
    const res = await deleteRoute(post({ password: 'right' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ deleted: true, recipes: 2 });
    expect(mockDeleteAccount).toHaveBeenCalledWith(`user-${userCounter}`, 'sam@example.com');
    const cookies = res.headers.getSetCookie().join('\n');
    expect(cookies).toMatch(/better-auth\.session_token=;/);
    expect(cookies).toMatch(/Max-Age=0/);
  });

  it('stops after five attempts in 15 minutes', async () => {
    mockVerifyPassword.mockRejectedValue(new Error('INVALID_PASSWORD'));
    for (let i = 0; i < 5; i += 1) {
      expect((await deleteRoute(post({ password: 'guess' }))).status).toBe(403);
    }
    const limited = await deleteRoute(post({ password: 'guess' }));
    expect(limited.status).toBe(429);
    expect(limited.headers.get('Retry-After')).toBeTruthy();
  });
});

describe('GET /api/account/export', () => {
  it('needs a signed-in cook', async () => {
    mockGetSession.mockResolvedValue(null);
    expect((await exportRoute()).status).toBe(401);
  });

  it('downloads the export as a JSON attachment', async () => {
    mockBuildExport.mockResolvedValue({ exportVersion: 1, recipes: [] });
    const res = await exportRoute();
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Disposition')).toBe('attachment; filename="recipebrowser-data-2026-09-30.json"');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(await res.json()).toEqual({ exportVersion: 1, recipes: [] });
  });
});
