/**
 * @jest-environment node
 */
jest.mock('@/lib/prisma', () => {
  const prismaMock = { user: { findUnique: jest.fn() } };
  return { __esModule: true, default: prismaMock, prisma: prismaMock };
});

import prisma from '@/lib/prisma';
import { getProfileHeaderData, profileHeaderSelect } from '../profile';

const findUnique = (prisma as unknown as { user: { findUnique: jest.Mock } }).user.findUnique;

const PRIVATE_FIELDS = [
  'email',
  'emailVerified',
  'password',
  'role',
  'stripeCustomerId',
  'subscriptionStatus',
  'subscriptionTier',
  'currentPeriodEnd',
  'sessions',
  'accounts',
];

function selectedKeys(select: Record<string, unknown>): string[] {
  return Object.keys(select).filter((key) => select[key] !== false);
}

beforeEach(() => findUnique.mockReset());

describe('profile header data', () => {
  it('never selects private user fields', () => {
    for (const field of PRIVATE_FIELDS) {
      expect(selectedKeys(profileHeaderSelect)).not.toContain(field);
    }
  });

  it('queries with an explicit select, not include', async () => {
    findUnique.mockResolvedValue(null);
    await getProfileHeaderData('user-2', 'viewer-1');
    const args = findUnique.mock.calls[0][0] as { select?: Record<string, unknown>; include?: unknown };
    expect(args.include).toBeUndefined();
    expect(args.select).toBeDefined();
    for (const field of PRIVATE_FIELDS) {
      expect(selectedKeys(args.select ?? {})).not.toContain(field);
    }
  });

  it('maps counts and follow state for a viewer who follows', async () => {
    findUnique.mockResolvedValue({
      id: 'user-2',
      name: 'Pearl',
      image: null,
      bio: 'Nan',
      isPublicSaved: true,
      xp: 120,
      _count: { recipes: 3, followedBy: 2, following: 1 },
      followedBy: [{ followerId: 'viewer-1' }],
    });
    const profile = await getProfileHeaderData('user-2', 'viewer-1');
    expect(profile).toEqual({
      user: {
        id: 'user-2',
        name: 'Pearl',
        image: null,
        bio: 'Nan',
        isPublicSaved: true,
        xp: 120,
        _count: { recipes: 3, followers: 2, following: 1 },
      },
      isFollowing: true,
    });
    expect(profile?.user).not.toHaveProperty('followedBy');
  });

  it('is not following for an anonymous visitor, and null for an unknown cook', async () => {
    findUnique.mockResolvedValueOnce({
      id: 'user-2',
      name: 'Pearl',
      image: null,
      bio: null,
      isPublicSaved: false,
      xp: 0,
      _count: { recipes: 0, followedBy: 0, following: 0 },
      followedBy: [],
    });
    expect((await getProfileHeaderData('user-2'))?.isFollowing).toBe(false);

    findUnique.mockResolvedValueOnce(null);
    expect(await getProfileHeaderData('missing')).toBeNull();
  });
});
