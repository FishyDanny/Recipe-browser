'use client'

import { useState } from 'react'
import { User, Send, Loader2, Star, Trash2, X } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface Comment {
  id: string
  content: string
  createdAt: string | Date
  authorId: string
  author: { 
    name: string | null; 
    image: string | null;
    ratings: { value: number }[]
  }
}

interface CommentsSectionProps {
  recipeId: string
  initialComments: any[] // Using any to bypass strict Prisma type matching for now, relying on runtime
  isAuthenticated: boolean
  currentUserRating: number | null
  currentUserId?: string
}

export function CommentsSection({ 
  recipeId, 
  initialComments, 
  isAuthenticated, 
  currentUserRating,
  currentUserId 
}: CommentsSectionProps) {
  const router = useRouter()
  const [comments, setComments] = useState(initialComments)
  const [newComment, setNewComment] = useState('')
  const [rating, setRating] = useState<number | null>(currentUserRating)
  const [loading, setLoading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const handleRatingChange = async (newRating: number | null) => {
    if (!isAuthenticated) return router.push('/login')
    
    // Optimistic update
    setRating(newRating)

    try {
      await fetch(`/api/recipes/${recipeId}/rating`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: newRating }),
      })
      router.refresh()
    } catch (error) {
      setRating(currentUserRating) // Revert
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isAuthenticated) return router.push('/login')
    if (!newComment.trim()) return

    setLoading(true)
    try {
      const res = await fetch(`/api/recipes/${recipeId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newComment, rating }), // Send rating to confirm upsert if changed
      })
      
      if (res.ok) {
        const comment = await res.json()
        setComments([comment, ...comments])
        setNewComment('')
        router.refresh()
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (commentId: string) => {
    if (!confirm('Delete this comment?')) return
    setDeletingId(commentId)
    try {
      const res = await fetch(`/api/recipes/${recipeId}/comments/${commentId}`, { method: 'DELETE' })
      if (res.ok) {
        setComments(comments.filter(c => c.id !== commentId))
        router.refresh()
      }
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="mt-12 pt-12 border-t border-stone-100">
      <h3 className="text-2xl font-bold text-stone-800 mb-8">Comments & Ratings ({comments.length})</h3>

      <div className="mb-10 bg-white p-6 rounded-2xl border border-stone-100 shadow-sm">
        <div className="mb-6 pb-6 border-b border-stone-100">
          <div className="flex justify-between items-center mb-2">
            <label className="block text-sm font-bold text-stone-700">Your Rating</label>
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
          <textarea
            className="w-full p-4 pr-14 rounded-2xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-stone-50 min-h-[100px] resize-none"
            placeholder={isAuthenticated ? "Share your thoughts..." : "Log in to comment"}
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !newComment.trim()}
            className="absolute bottom-4 right-4 p-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all btn-bounce"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </form>
      </div>

      <div className="space-y-6">
        {comments.map((comment) => {
          const authorRating = comment.author.ratings?.[0]?.value || null
          return (
            <div key={comment.id} className="flex gap-4 group">
              <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-700 shrink-0 overflow-hidden">
                {comment.author.image ? (
                  <img src={comment.author.image} alt={comment.author.name || ''} className="w-full h-full object-cover" />
                ) : (
                  <User size={20} />
                )}
              </div>
              <div className="flex-1 bg-stone-50 p-4 rounded-2xl rounded-tl-none relative">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-stone-800 text-sm">{comment.author.name || 'Anonymous'}</span>
                    {authorRating && (
                      <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-bold">
                        <Star size={10} className="fill-current" />
                        {authorRating}/10
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-stone-400">{new Date(comment.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="text-stone-600 text-sm pr-6">{comment.content}</p>
                
                {currentUserId === comment.authorId && (
                  <button 
                    onClick={() => handleDelete(comment.id)}
                    className="absolute top-4 right-4 text-stone-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                    disabled={deletingId === comment.id}
                  >
                    {deletingId === comment.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
