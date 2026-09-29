'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Heart, Bookmark, Loader2, GitFork } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { remixRecipeAction } from '@/actions/recipe-actions';
import { Dialog } from './Dialog';

interface RecipeInteractionsProps {
  recipeId: string;
  recipeTitle: string;
  initialLikes: number;
  initialFavorites: number;
  isLiked?: boolean;
  isFavorited?: boolean;
  isAuthenticated: boolean;
}

interface ToggleResponse {
  active: boolean;
  count: number;
}

type ToggleKind = 'like' | 'favorite';

export function RecipeInteractions({
  recipeId,
  recipeTitle,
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
  // Tracked per button, so saving while a like is still in flight is not dropped.
  const [pending, setPending] = useState<Record<ToggleKind, boolean>>({ like: false, favorite: false });
  const [error, setError] = useState<string | null>(null);
  const [showRemix, setShowRemix] = useState(false);
  const [remixNote, setRemixNote] = useState('');
  const [remixError, setRemixError] = useState<string | null>(null);
  const [isRemixing, startRemix] = useTransition();

  const loginHref = `/login?callbackUrl=${encodeURIComponent(pathname)}`;

  const handleToggle = async (kind: ToggleKind) => {
    if (!isAuthenticated) {
      router.push(loginHref);
      return;
    }
    if (pending[kind]) return;

    const wasActive = kind === 'like' ? liked : favorited;
    const nextActive = !wasActive;
    const setActive = kind === 'like' ? setLiked : setFavorited;
    const setCount = kind === 'like' ? setLikes : setFavorites;

    setPending((current) => ({ ...current, [kind]: true }));
    setError(null);
    setActive(nextActive);
    setCount((count) => Math.max(0, count + (nextActive ? 1 : -1)));

    try {
      // Send the state we want rather than "toggle", so a double click or a
      // stale page can never undo a like by accident.
      const res = await fetch(`/api/recipes/${recipeId}/${kind}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: nextActive }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data: ToggleResponse = await res.json();
      setActive(data.active);
      setCount(data.count);
    } catch {
      setActive(wasActive);
      setCount((count) => Math.max(0, count + (nextActive ? -1 : 1)));
      setError(kind === 'like' ? "Couldn't save your like. Try again." : "Couldn't save this recipe. Try again.");
    } finally {
      setPending((current) => ({ ...current, [kind]: false }));
    }
  };

  const openRemix = () => {
    if (!isAuthenticated) {
      router.push(loginHref);
      return;
    }
    setRemixError(null);
    setShowRemix(true);
  };

  const confirmRemix = () => {
    startRemix(async () => {
      const result = await remixRecipeAction(recipeId, remixNote);
      if ('newRecipeSlug' in result && result.newRecipeSlug) {
        router.push(`/recipes/${result.newRecipeSlug}/edit`);
      } else {
        setRemixError("Couldn't create your remix. Try again in a moment.");
      }
    });
  };

  const pillBase =
    'inline-flex items-center gap-2 px-4 py-2 rounded-full border font-semibold transition-colors disabled:opacity-60';

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => handleToggle('like')}
          aria-pressed={liked}
          aria-label={`${liked ? 'Unlike' : 'Like'} this recipe, ${likes} ${likes === 1 ? 'like' : 'likes'}`}
          disabled={pending.like}
          className={`${pillBase} ${
            liked ? 'bg-tomato-50 border-tomato-300 text-tomato-700' : 'bg-white border-stone-300 text-stone-700 hover:bg-tomato-50'
          }`}
        >
          <Heart size={18} aria-hidden="true" className={liked ? 'fill-current' : ''} />
          <span aria-hidden="true">{likes}</span>
        </button>

        <button
          type="button"
          onClick={() => handleToggle('favorite')}
          aria-pressed={favorited}
          aria-label={favorited ? 'Saved to your cookbook. Remove it' : 'Save to your cookbook'}
          disabled={pending.favorite}
          className={`${pillBase} ${
            favorited ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-white border-stone-300 text-stone-700 hover:bg-amber-50'
          }`}
        >
          <Bookmark size={18} aria-hidden="true" className={favorited ? 'fill-current' : ''} />
          <span>{favorited ? 'Saved' : 'Save'}</span>
          <span className="text-stone-500 font-normal" aria-hidden="true">
            {favorites}
          </span>
        </button>

        <button
          type="button"
          onClick={openRemix}
          disabled={isRemixing}
          className={`${pillBase} bg-white border-stone-300 text-stone-700 hover:bg-emerald-50`}
        >
          {isRemixing ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <GitFork size={18} aria-hidden="true" />}
          Remix
        </button>
      </div>

      <p role="status" aria-live="polite" className={error ? 'mt-2 text-sm text-red-700' : 'sr-only'}>
        {error ?? ''}
      </p>

      {showRemix && (
        <Dialog title="Make your own version" onClose={() => setShowRemix(false)} className="max-w-md">
          <p className="text-stone-600 text-sm mb-4">
            RecipeBrowser copies <strong className="text-stone-900">{recipeTitle}</strong> into your recipes and opens
            it for editing. Your version stays linked to this one in the family recipe tree, so everyone can see what
            changed.
          </p>
          <label htmlFor="remix-note" className="block text-sm font-semibold text-stone-800 mb-1">
            What will you change? <span className="font-normal text-stone-600">(optional)</span>
          </label>
          <textarea
            id="remix-note"
            rows={3}
            maxLength={280}
            value={remixNote}
            onChange={(event) => setRemixNote(event.target.value)}
            placeholder="For example: slow cooker instead of the oven, less stock"
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-stone-900 focus:ring-2 focus:ring-tomato-600 focus:border-transparent"
          />
          <p className="text-xs text-stone-600 mt-2">
            Remixes are public during the beta. Keeping a remix private to your family is part of the planned{' '}
            <Link href="/pricing" className="underline text-tomato-700">
              Family plan
            </Link>
            .
          </p>
          {remixError && (
            <p role="alert" className="text-sm text-red-700 mt-3">
              {remixError}
            </p>
          )}
          <div className="flex justify-end gap-3 mt-5">
            <button
              type="button"
              onClick={() => setShowRemix(false)}
              className="px-4 py-2 text-stone-700 font-medium hover:bg-stone-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmRemix}
              disabled={isRemixing}
              className="inline-flex items-center gap-2 px-4 py-2 bg-tomato-600 text-white font-semibold rounded-lg hover:bg-tomato-700 disabled:opacity-60"
            >
              {isRemixing && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
              Create my version
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
