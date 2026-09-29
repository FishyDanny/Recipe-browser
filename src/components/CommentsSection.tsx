'use client'

import { useState } from 'react'
import { Send, Loader2, Star, Trash2, X, ImagePlus } from 'lucide-react'
import { useRouter, usePathname } from 'next/navigation'
import Image from 'next/image'
import { StarRating } from './StarRating'
import { Avatar } from './Avatar'
import { prepareImageFile, ImageUploadError } from '@/lib/client-image'
import { MAX_COMMENT_PHOTOS } from '@/lib/image-limits'
import { parseRecipePhotos } from '@/lib/recipeDataSafety'

interface Comment {
  id: string
  content: string
  photos?: string | null
  createdAt: string | Date
  authorId: string
  author: {
    name: string | null
    image: string | null
    ratings: { value: number }[]
  }
}

interface CommentsSectionProps {
  recipeId: string
  initialComments: Comment[]
  isAuthenticated: boolean
  currentUserRating: number | null
  currentUserId?: string
}

interface ErrorBody {
  error?: string
}

const dateFormatter = new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })

async function readError(res: Response, fallback: string): Promise<string> {
  try {
    const body: ErrorBody = await res.json()
    return body.error ?? fallback
  } catch {
    return fallback
  }
}

export function CommentsSection({
  recipeId,
  initialComments,
  isAuthenticated,
  currentUserRating,
  currentUserId,
}: CommentsSectionProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [comments, setComments] = useState(initialComments)
  const [newComment, setNewComment] = useState('')
  const [rating, setRating] = useState<number | null>(currentUserRating)
  const [loading, setLoading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [photos, setPhotos] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [ratingMessage, setRatingMessage] = useState<string>('')

  const loginHref = `/login?callbackUrl=${encodeURIComponent(pathname)}`

  const addFiles = async (files: Array<File | Blob>) => {
    setError(null)
    for (const file of files) {
      if (photos.length >= MAX_COMMENT_PHOTOS) {
        setError(`You can add up to ${MAX_COMMENT_PHOTOS} photos to a comment.`)
        return
      }
      try {
        const prepared = await prepareImageFile(file)
        setPhotos((previous) => (previous.length >= MAX_COMMENT_PHOTOS ? previous : [...previous, prepared]))
      } catch (uploadError) {
        setError(uploadError instanceof ImageUploadError ? uploadError.message : "Couldn't add that photo.")
      }
    }
  }

  const handlePaste = (event: React.ClipboardEvent) => {
    const files = Array.from(event.clipboardData.items)
      .filter((item) => item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter((file): file is File => file !== null)
    if (files.length > 0) {
      event.preventDefault()
      void addFiles(files)
    }
  }

  const handleRatingChange = async (newRating: number | null) => {
    if (!isAuthenticated) {
      router.push(loginHref)
      return
    }
    const previous = rating
    setRating(newRating)
    setRatingMessage('')

    try {
      const res = await fetch(`/api/recipes/${recipeId}/rating`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: newRating }),
      })
      if (!res.ok) throw new Error(await readError(res, "Couldn't save your rating."))
      setRatingMessage(newRating ? `Saved: ${newRating} out of 5` : 'Rating cleared')
      router.refresh()
    } catch (ratingError) {
      setRating(previous)
      setRatingMessage(ratingError instanceof Error ? ratingError.message : "Couldn't save your rating.")
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!isAuthenticated) {
      router.push(loginHref)
      return
    }
    if (!newComment.trim() && photos.length === 0) return

    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/recipes/${recipeId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newComment, rating, photos }),
      })

      if (!res.ok) {
        setError(await readError(res, "Couldn't post your comment. Try again."))
        return
      }
      const comment: Comment = await res.json()
      setComments([comment, ...comments])
      setNewComment('')
      setPhotos([])
      router.refresh()
    } catch {
      setError("Couldn't post your comment. Check your connection and try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (commentId: string) => {
    setDeletingId(commentId)
    setError(null)
    try {
      const res = await fetch(`/api/recipes/${recipeId}/comments/${commentId}`, { method: 'DELETE' })
      if (!res.ok) {
        setError("Couldn't delete that comment. Try again.")
        return
      }
      setComments(comments.filter((c) => c.id !== commentId))
      router.refresh()
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section aria-labelledby="comments-heading" className="border-t border-stone-200 pt-8">
      <h2 id="comments-heading" className="text-2xl font-bold text-stone-900 mb-6">
        Comments and ratings ({comments.length})
      </h2>

      <div className="mb-10 bg-stone-50 p-5 rounded-2xl border border-stone-200">
        <fieldset className="mb-5 pb-5 border-b border-stone-200">
          <legend className="text-sm font-semibold text-stone-800 mb-2">Your rating</legend>
          <div className="flex items-center gap-3">
            <StarRating rating={rating} onChange={handleRatingChange} />
            {rating && (
              <button
                type="button"
                onClick={() => handleRatingChange(null)}
                className="text-sm text-stone-600 hover:text-red-700 inline-flex items-center gap-1 underline"
              >
                <X size={14} aria-hidden="true" /> Clear
              </button>
            )}
          </div>
          <p role="status" className="text-sm text-stone-600 mt-1 min-h-[1.25rem]">
            {ratingMessage}
          </p>
        </fieldset>

        {isAuthenticated ? (
          <form onSubmit={handleSubmit}>
            <label htmlFor="new-comment" className="block text-sm font-semibold text-stone-800 mb-2">
              Add a comment
            </label>
            {photos.length > 0 && (
              <ul className="flex gap-2 mb-2 flex-wrap" aria-label="Photos to post">
                {photos.map((photo, i) => (
                  <li key={i} className="relative w-20 h-20 rounded-lg overflow-hidden border border-stone-200">
                    <Image src={photo} alt={`Photo ${i + 1} to post`} fill sizes="80px" unoptimized className="object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotos(photos.filter((_, index) => index !== i))}
                      className="absolute top-0.5 right-0.5 bg-stone-900/80 text-white rounded-full p-1"
                      aria-label={`Remove photo ${i + 1}`}
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <textarea
              id="new-comment"
              className="w-full p-4 rounded-xl border border-stone-300 focus:ring-2 focus:ring-tomato-600 focus:border-transparent bg-white min-h-[100px] resize-y"
              placeholder="How did it go? Any changes you made? You can paste a photo."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onPaste={handlePaste}
              disabled={loading}
              maxLength={2000}
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-stone-700 hover:bg-stone-200 cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-tomato-600">
                <ImagePlus size={18} aria-hidden="true" />
                Add photos
                <input
                  type="file"
                  className="sr-only"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? [])
                    e.target.value = ''
                    void addFiles(files)
                  }}
                />
              </label>
              <button
                type="submit"
                disabled={loading || (!newComment.trim() && photos.length === 0)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-tomato-600 text-white font-semibold rounded-xl hover:bg-tomato-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
                Post comment
              </button>
            </div>
            {error && (
              <p role="alert" className="mt-2 text-sm text-red-700">
                {error}
              </p>
            )}
          </form>
        ) : (
          <p className="text-stone-700">
            <a href={loginHref} className="font-semibold text-tomato-700 underline">
              Log in
            </a>{' '}
            to comment or rate this recipe.
          </p>
        )}
      </div>

      {comments.length === 0 ? (
        <p className="text-stone-600">No comments yet. Cooked it? Tell everyone how it went.</p>
      ) : (
        <ul className="space-y-6">
          {comments.map((comment) => {
            const authorRating = comment.author.ratings?.[0]?.value || null
            const commentPhotos = parseRecipePhotos(comment.photos)
            return (
              <li key={comment.id} className="flex gap-4">
                <Avatar name={comment.author.name} image={comment.author.image} size={40} />
                <div className="flex-1 bg-stone-50 p-4 rounded-2xl rounded-tl-none border border-stone-200">
                  <div className="flex flex-wrap justify-between items-start gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-stone-900 text-sm">{comment.author.name || 'A home cook'}</span>
                      {authorRating && (
                        <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-900 rounded-full text-xs font-bold">
                          <Star size={10} className="fill-current" aria-hidden="true" />
                          <span className="sr-only">Rated </span>
                          {authorRating}/5
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-stone-600">
                      <time dateTime={new Date(comment.createdAt).toISOString()}>
                        {dateFormatter.format(new Date(comment.createdAt))}
                      </time>
                    </span>
                  </div>
                  {comment.content && <p className="text-stone-800 text-sm">{comment.content}</p>}
                  {commentPhotos.length > 0 && (
                    <div className="mt-3 flex gap-2 flex-wrap">
                      {commentPhotos.map((photo, i) => (
                        <Image
                          key={i}
                          src={photo}
                          alt={`Photo ${i + 1} from ${comment.author.name || 'a home cook'}`}
                          width={96}
                          height={96}
                          unoptimized
                          className="object-cover rounded-lg border border-stone-200 w-24 h-24"
                        />
                      ))}
                    </div>
                  )}

                  {currentUserId === comment.authorId && (
                    <button
                      type="button"
                      onClick={() => handleDelete(comment.id)}
                      className="mt-2 inline-flex items-center gap-1 text-xs text-stone-600 hover:text-red-700 underline"
                      disabled={deletingId === comment.id}
                    >
                      {deletingId === comment.id ? (
                        <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 size={12} aria-hidden="true" />
                      )}
                      Delete comment
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
