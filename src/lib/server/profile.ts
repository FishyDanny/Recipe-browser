import prisma from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

/**
 * The only user fields a profile page may load. The profile header is a
 * client component, so anything selected here is sent to the browser:
 * never add email, role, password, Stripe or subscription fields.
 */
export const profileHeaderSelect = {
  id: true,
  name: true,
  image: true,
  bio: true,
  isPublicSaved: true,
  xp: true,
  _count: { select: { recipes: true, followedBy: true, following: true } },
} satisfies Prisma.UserSelect;

export interface ProfileHeaderUser {
  id: string;
  name: string | null;
  image: string | null;
  bio: string | null;
  isPublicSaved: boolean;
  xp: number | null;
  _count: { recipes: number; followers: number; following: number };
}

export interface PublicProfile {
  user: ProfileHeaderUser;
  /** True when the signed-in viewer follows this cook. */
  isFollowing: boolean;
}

/** Loads what a profile header shows, and whether the viewer follows this cook. */
export async function getProfileHeaderData(userId: string, viewerId?: string): Promise<PublicProfile | null> {
  const row = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...profileHeaderSelect,
      // Only the viewer's own follow row, if any; an empty id matches nothing.
      followedBy: { where: { followerId: viewerId ?? '' }, select: { followerId: true }, take: 1 },
    },
  });
  if (!row) return null;

  const { _count, followedBy, ...fields } = row;
  return {
    user: {
      ...fields,
      _count: { recipes: _count.recipes, followers: _count.followedBy, following: _count.following },
    },
    isFollowing: Boolean(viewerId) && followedBy.length > 0,
  };
}
