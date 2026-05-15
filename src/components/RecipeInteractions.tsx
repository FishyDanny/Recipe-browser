'use client';

import { useState, useTransition } from 'react';
import { Heart, Star, Loader2, GitFork } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { remixRecipeAction } from '@/actions/recipe-actions';

interface RecipeInteractionsProps {
  recipeId: string;
  initialLikes: number;
  initialFavorites: number;
  isLiked?: boolean;
  isFavorited?: boolean;
  isAuthenticated: boolean;
}

export function RecipeInteractions({
  recipeId,
  initialLikes,
  initialFavorites,
  isLiked = false,
  isFavorited = false,
  isAuthenticated,
}: RecipeInteractionsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [likes, setLikes] = useState(initialLikes);
  const [favorites, setFavorites] = useState(initialFavorites);
  const [liked, setLiked] = useState(isLiked);
  const [favorited, setFavorited] = useState(isFavorited);
  const [loading, setLoading] = useState(false);
  const [isRemixing, startRemix] = useTransition();

  const handleRemix = () => {
    if (!isAuthenticated) {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }

    if (
      confirm(
        'Create a remix of this recipe? This will create a copy for you to edit.'
      )
    ) {
      startRemix(async () => {
        const result = await remixRecipeAction(recipeId);
        if (result.success && result.newRecipeSlug) {
          router.push(`/recipes/${result.newRecipeSlug}/edit`);
        } else {
          alert('Failed to remix recipe');
        }
      });
    }
  };

  const handleInteraction = async (type: 'like' | 'favorite') => {
    if (!isAuthenticated) {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }

    if (loading) return;
    setLoading(true);

    // Optimistic UI Update
    if (type === 'like') {
      setLiked(!liked);
      setLikes((prev) => (liked ? prev - 1 : prev + 1));
    } else {
      setFavorited(!favorited);
      setFavorites((prev) => (favorited ? prev - 1 : prev + 1));
    }

    try {
      const res = await fetch(`/api/recipes/${recipeId}/${type}`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error();
    } catch {
      // Revert if error
      if (type === 'like') {
        setLiked(!liked);
        setLikes((prev) => (!liked ? prev - 1 : prev + 1));
      } else {
        setFavorited(!favorited);
        setFavorites((prev) => (!favorited ? prev - 1 : prev + 1));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex gap-4">
      <button
        onClick={() => handleInteraction('like')}
        className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all border ${
          liked
            ? 'bg-rose-50 border-rose-200 text-rose-600'
            : 'bg-white border-stone-200 text-stone-600 hover:bg-rose-50 hover:text-rose-500'
        }`}
      >
        <Heart size={20} className={liked ? 'fill-current' : ''} />
        <span className="font-semibold">{likes}</span>
      </button>

      <button
        onClick={() => handleInteraction('favorite')}
        className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all border ${
          favorited
            ? 'bg-amber-50 border-amber-200 text-amber-600'
            : 'bg-white border-stone-200 text-stone-600 hover:bg-amber-50 hover:text-amber-500'
        }`}
      >
        <Star size={20} className={favorited ? 'fill-current' : ''} />
        <span className="font-semibold">{favorites}</span>
      </button>

      <button
        onClick={handleRemix}
        disabled={isRemixing}
        className="flex items-center gap-2 px-4 py-2 rounded-full transition-all border bg-white border-stone-200 text-stone-600 hover:bg-purple-50 hover:text-purple-600 disabled:opacity-50"
        title="Remix this recipe"
      >
        {isRemixing ? (
          <Loader2 size={20} className="animate-spin" />
        ) : (
          <GitFork size={20} />
        )}
        <span className="font-semibold">Remix</span>
      </button>
    </div>
  );
}
