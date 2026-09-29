'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Avatar } from './Avatar';
import { Settings } from 'lucide-react';
import { EditProfileModal } from './EditProfileModal';
import type { ProfileHeaderUser } from '@/lib/server/profile';

interface ProfileHeaderProps {
  user: ProfileHeaderUser;
  isCurrentUser: boolean;
  isFollowing?: boolean;
  /** Whether the visitor is signed in; anonymous visitors are sent to log in to follow. */
  isAuthenticated?: boolean;
}

interface FollowResponse {
  following: boolean;
  followers: number;
}

export function ProfileHeader({
  user,
  isCurrentUser,
  isFollowing = false,
  isAuthenticated = true,
}: ProfileHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [showEditModal, setShowEditModal] = useState(false);
  const [following, setFollowing] = useState(isFollowing);
  const [followers, setFollowers] = useState(user._count.followers);
  const [followPending, setFollowPending] = useState(false);
  const [followError, setFollowError] = useState<string | null>(null);

  // Level Calculation
  const xp = user.xp || 0;
  const level = Math.floor(xp / 100) + 1;
  const xpForNextLevel = 100;
  const progress = ((xp % 100) / xpForNextLevel) * 100;

  const handleFollow = async () => {
    if (!isAuthenticated) {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    if (followPending) return;
    const wanted = !following;
    setFollowPending(true);
    setFollowError(null);
    try {
      // Send the wanted state, not "toggle", so a stale page cannot undo a follow.
      const res = await fetch(`/api/user/${user.id}/follow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ following: wanted }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data: FollowResponse = await res.json();
      setFollowing(data.following);
      setFollowers(data.followers);
    } catch {
      setFollowError(wanted ? "Couldn't follow this cook. Try again." : "Couldn't unfollow. Try again.");
    } finally {
      setFollowPending(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-8 mb-8 shadow-sm border border-stone-100 relative overflow-hidden">
      {/* Background Decoration */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-50 rounded-full -translate-y-1/2 translate-x-1/2 opacity-50 pointer-events-none" />

      <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
        <div className="relative">
          <Avatar name={user.name} image={user.image} size={128} className="border-4 border-white shadow-lg" />
          {/* Level Badge */}
          <div
            className="absolute -bottom-2 -right-2 bg-amber-400 text-white w-10 h-10 rounded-full flex items-center justify-center font-bold border-4 border-white shadow-md"
            title={`Level ${level} (${xp} XP)`}
          >
            {level}
          </div>
        </div>

        <div className="flex-1 text-center md:text-left space-y-4">
          <div>
            <h1 className="text-3xl font-bold text-stone-800">{user.name}</h1>
            {user.bio && (
              <p className="text-stone-600 mt-2 max-w-lg">{user.bio}</p>
            )}

            {/* XP Bar */}
            <div className="mt-3 flex items-center gap-3 max-w-xs mx-auto md:mx-0">
              <div className="h-2 flex-1 bg-stone-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-1000"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-xs text-stone-400 font-medium whitespace-nowrap">
                {xp} XP
              </span>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-6 text-sm text-stone-500">
            <div className="text-center md:text-left">
              <span className="block font-bold text-lg text-stone-800">
                {user._count.recipes}
              </span>
              Recipes
            </div>
            <div className="text-center md:text-left">
              <span className="block font-bold text-lg text-stone-800">
                {followers}
              </span>
              Followers
            </div>
            <div className="text-center md:text-left">
              <span className="block font-bold text-lg text-stone-800">
                {user._count.following}
              </span>
              Following
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          {isCurrentUser ? (
            <button
              onClick={() => setShowEditModal(true)}
              className="px-6 py-2 bg-stone-100 text-stone-700 font-bold rounded-full hover:bg-stone-200 transition-colors flex items-center gap-2"
            >
              <Settings size={18} /> Edit Profile
            </button>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={handleFollow}
                disabled={followPending}
                className={`px-8 py-2.5 rounded-full font-bold transition-all transform active:scale-95 disabled:opacity-60 ${
                  following
                    ? 'bg-stone-100 text-stone-700 hover:bg-red-50 hover:text-red-600'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md'
                }`}
              >
                {following ? 'Unfollow' : 'Follow'}
              </button>
              {followError && (
                <p role="alert" className="text-sm text-red-700">
                  {followError}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {showEditModal && (
        <EditProfileModal
          initialBio={user.bio || ''}
          initialIsPublicSaved={user.isPublicSaved}
          initialImage={user.image || ''}
          onClose={() => setShowEditModal(false)}
        />
      )}
    </div>
  );
}
