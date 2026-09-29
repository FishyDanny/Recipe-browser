/**
 * @jest-environment node
 */
const mockAuthGetSession = jest.fn();
const mockFindUnique = jest.fn();
const mockNotFound = jest.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});

jest.mock('@/lib/auth', () => ({
  auth: { api: { getSession: () => mockAuthGetSession() } },
}));
jest.mock('next/headers', () => ({ headers: async () => new Headers() }));
jest.mock('next/navigation', () => ({ notFound: () => mockNotFound() }));
jest.mock('@/lib/prisma', () => {
  const prismaMock = {
    user: { findUnique: (args: unknown) => mockFindUnique(args) },
    sponsorImpression: { count: jest.fn().mockResolvedValue(0), findMany: jest.fn().mockResolvedValue([]) },
    sponsor: { count: jest.fn().mockResolvedValue(0), findMany: jest.fn().mockResolvedValue([]) },
    recipe: { count: jest.fn().mockResolvedValue(0) },
  };
  return { __esModule: true, default: prismaMock, prisma: prismaMock };
});

import { getAdminUser } from '@/lib/auth-utils';
import AdminDashboardPage from '../page';

beforeEach(() => jest.clearAllMocks());

describe('/admin access', () => {
  it('returns 404 to anonymous visitors without querying stats', async () => {
    mockAuthGetSession.mockResolvedValue(null);
    await expect(AdminDashboardPage()).rejects.toThrow('NEXT_NOT_FOUND');
    expect(await getAdminUser()).toBeNull();
    expect(mockFindUnique).not.toHaveBeenCalled();
  });

  it('returns 404 to signed-in cooks who are not admins', async () => {
    mockAuthGetSession.mockResolvedValue({ user: { id: 'user-1' } });
    mockFindUnique.mockResolvedValue({ id: 'user-1', name: 'Sam', role: 'user' });
    await expect(AdminDashboardPage()).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('renders for an admin, checking the role in the database', async () => {
    mockAuthGetSession.mockResolvedValue({ user: { id: 'admin-1' } });
    mockFindUnique.mockResolvedValue({ id: 'admin-1', name: 'Site Admin', role: 'admin' });
    await expect(AdminDashboardPage()).resolves.toBeTruthy();
    expect(mockNotFound).not.toHaveBeenCalled();
    expect(await getAdminUser()).toEqual({ id: 'admin-1', name: 'Site Admin' });
  });
});
