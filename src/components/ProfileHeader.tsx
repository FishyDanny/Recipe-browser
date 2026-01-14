'use client'

import { useState } from 'react'
import { User, Settings, Users } from 'lucide-react'
import { EditProfileModal } from './EditProfileModal'
import { useRouter } from 'next/navigation'

interface ProfileHeaderProps {
  user: {
    id: string
    name: string | null
    image: string | null
    bio: string | null
    isPublicSaved: boolean
    _count: {
      recipes: number
      followers: number
      following: number
    }
  }
  isCurrentUser: boolean
  isFollowing?: boolean
}

export function ProfileHeader({ user, isCurrentUser, isFollowing }: ProfileHeaderProps) {
  const router = useRouter()
  const [showEditModal, setShowEditModal] = useState(false)
  const [following, setFollowing] = useState(isFollowing)
  const [followersCount, setFollowersCount] = useState(user._count.followers)

  const handleFollow = async () => {
    // Optimistic UI
    const nextState = !following
    setFollowing(nextState)
    setFollowersCount(prev => nextState ? prev + 1 : prev - 1)

    try {
      const res = await fetch(`/api/user/${user.id}/follow`, { method: 'POST' })
      if (!res.ok) throw new Error()
    } catch (e) {
      // Revert
      setFollowing(!nextState)
      setFollowersCount(prev => !nextState ? prev + 1 : prev - 1)
    }
  }

  return (
    <div className="bg-white rounded-3xl p-8 mb-8 shadow-sm border border-stone-100">
      <div className="flex flex-col md:flex-row items-center gap-8">
        <div className="w-32 h-32 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-700 text-5xl font-bold border-4 border-white shadow-lg overflow-hidden shrink-0">
          {user.image ? (
            <img src={user.image} alt={user.name || ''} className="w-full h-full object-cover" />
          ) : (
            user.name?.charAt(0).toUpperCase() || <User size={48} />
          )}
        </div>
        
        <div className="flex-1 text-center md:text-left space-y-4">
          <div>
            <h1 className="text-3xl font-bold text-stone-800">{user.name}</h1>
            {user.bio && <p className="text-stone-600 mt-2 max-w-lg">{user.bio}</p>}
          </div>

          <div className="flex items-center justify-center md:justify-start gap-6 text-sm text-stone-500">
            <div className="text-center md:text-left">
              <span className="block font-bold text-lg text-stone-800">{user._count.recipes}</span>
              Recipes
            </div>
            <div className="text-center md:text-left">
              <span className="block font-bold text-lg text-stone-800">{followersCount}</span>
              Followers
            </div>
            <div className="text-center md:text-left">
              <span className="block font-bold text-lg text-stone-800">{user._count.following}</span>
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
            <button
              onClick={handleFollow}
              className={`px-8 py-2.5 rounded-full font-bold transition-all transform active:scale-95 ${
                following
                  ? 'bg-stone-100 text-stone-700 hover:bg-red-50 hover:text-red-600'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md'
              }`}
            >
              {following ? 'Unfollow' : 'Follow'}
            </button>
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
  )
}
