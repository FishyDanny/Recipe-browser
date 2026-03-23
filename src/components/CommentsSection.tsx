'use client';

import { useState } from 'react';
import {
  User,
  Send,
  Loader2,
  Star,
  Trash2,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import Image from 'next/image';
interface CommentsSectionProps {
  recipeId: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialComments: any[]; // Using any to bypass strict Prisma type matching for now, relying on runtime
  isAuthenticated: boolean;
  currentUserRating: number | null;
  currentUserId?: string;
}

export function CommentsSection({
  recipeId,
  initialComments,
  isAuthenticated,
  currentUserRating,
  currentUserId,
}: CommentsSectionProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [comments, setComments] = useState(initialComments);
  const [newComment, setNewComment] = useState('');
  const [rating, setRating] = useState<number | null>(currentUserRating);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        e.preventDefault();
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = (event) => {
            if (event.target?.result)
              setPhotos((prev) => [...prev, event.target!.result as string]);
          };
          reader.readAsDataURL(blob);
        }
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result)
            setPhotos((prev) => [...prev, event.target!.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const handleRatingChange = async (newRating: number | null) => {
    if (!isAuthenticated) return router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);

    // Optimistic update
    setRating(newRating);

    try {
      await fetch(`/api/recipes/${recipeId}/rating`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: newRating }),
      });
      router.refresh();
    } catch {
      setRating(currentUserRating); // Revert
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) return router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
    if (!newComment.trim() && photos.length === 0) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/recipes/${recipeId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newComment, rating, photos }), // Send rating to confirm upsert if changed
      });

      if (res.ok) {
        const comment = await res.json();
        setComments([comment, ...comments]);
        setNewComment('');
        setPhotos([]);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!confirm('Delete this comment?')) return;
    setDeletingId(commentId);
    try {
      const res = await fetch(
        `/api/recipes/${recipeId}/comments/${commentId}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        setComments(comments.filter((c) => c.id !== commentId));
        router.refresh();
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mt-12 pt-12 border-t border-stone-100">
      <h3 className="text-2xl font-bold text-stone-800 mb-8">
        Comments & Ratings ({comments.length})
      </h3>

      <div className="mb-10 bg-white p-6 rounded-2xl border border-stone-100 shadow-sm">
        <div className="mb-6 pb-6 border-b border-stone-100">
          <div className="flex justify-between items-center mb-2">
            <label className="block text-sm font-bold text-stone-700">
              Your Rating
            </label>
            {rating && (
              <button
                onClick={() => handleRatingChange(null)}
                className="text-xs text-stone-400 hover:text-red-500 flex items-center gap-1"
              >
                <X size={12} /> Clear
              </button>
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handleRatingChange(num === rating ? null : num)}
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  rating !== null && num <= rating
                    ? 'bg-amber-400 text-white shadow-sm scale-105'
                    : 'bg-stone-50 text-stone-400 hover:bg-stone-100'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="relative">
          {photos.length > 0 && (
            <div className="flex gap-2 mb-2 flex-wrap">
              {photos.map((photo, i) => (
                <div
                  key={i}
                  className="relative w-20 h-20 rounded-lg overflow-hidden border border-stone-200 group"
                >
                  <Image
                    src={photo}
                    alt="Preview"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removePhoto(i)}
                    className="absolute top-0 right-0 bg-red-500 text-white p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <textarea
            className="w-full p-4 pr-14 rounded-2xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-stone-50 min-h-[100px] resize-none"
            placeholder={
              isAuthenticated
                ? 'Share your thoughts... (Paste images supported)'
                : 'Log in to comment'
            }
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            onPaste={handlePaste}
            disabled={loading}
          />
          <div className="absolute bottom-4 right-4 flex gap-2">
            <label
              className="p-2 text-stone-400 hover:text-emerald-600 cursor-pointer transition-colors btn-bounce"
              title="Add photos"
            >
              <ImageIcon size={18} />
              <input
                type="file"
                className="hidden"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
              />
            </label>
            <button
              type="submit"
              disabled={loading || (!newComment.trim() && photos.length === 0)}
              className="p-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all btn-bounce"
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={18} />
              )}
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-6">
        {comments.map((comment) => {
          const authorRating = comment.author.ratings?.[0]?.value || null;
          return (
            <div key={comment.id} className="flex gap-4 group">
              <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-700 shrink-0 overflow-hidden">
                {comment.author.image ? (
                  <Image
                    src={comment.author.image}
                    alt={comment.author.name || ''}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <User size={20} />
                )}
              </div>
              <div className="flex-1 bg-stone-50 p-4 rounded-2xl rounded-tl-none relative">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-stone-800 text-sm">
                      {comment.author.name || 'Anonymous'}
                    </span>
                    {authorRating && (
                      <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-bold">
                        <Star size={10} className="fill-current" />
                        {authorRating}/10
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-stone-400">
                    {new Date(comment.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-stone-600 text-sm pr-6">{comment.content}</p>
                {comment.photos && (
                  <div className="mt-3 flex gap-2 flex-wrap">
                    {(() => {
                      try {
                        const parsedPhotos = JSON.parse(comment.photos);
                        return (
                          Array.isArray(parsedPhotos) &&
                          parsedPhotos.map((photo: string, i: number) => (
                            <Image
                              key={i}
                              src={photo}
                              alt="User photo"
                              width={96}
                              height={96}
                              unoptimized
                              className="object-cover rounded-lg border border-stone-200"
                            />
                          ))
                        );
                      } catch {
                        return null;
                      }
                    })()}
                  </div>
                )}

                {currentUserId === comment.authorId && (
                  <button
                    onClick={() => handleDelete(comment.id)}
                    className="absolute top-4 right-4 text-stone-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                    disabled={deletingId === comment.id}
                  >
                    {deletingId === comment.id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
