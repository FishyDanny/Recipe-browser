'use client'

import { Star } from 'lucide-react'
import { useState } from 'react'

interface StarRatingProps {
  rating: number | null
  onChange: (rating: number | null) => void
  size?: number
}

export function StarRating({ rating, onChange, size = 28 }: StarRatingProps) {
  const [hoverRating, setHoverRating] = useState<number | null>(null)

  const displayRating = hoverRating ?? rating ?? 0

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const isFilled = star <= displayRating

        return (
          <button
            key={star}
            type="button"
            onMouseEnter={() => setHoverRating(star)}
            onMouseLeave={() => setHoverRating(null)}
            onClick={() => onChange(rating === star ? null : star)}
            className="transition-transform hover:scale-110 focus:outline-none"
            aria-label={isFilled ? `Rated ${star} stars` : `Rate ${star} stars`}
          >
            <Star
              size={size}
              className={
                isFilled
                  ? 'fill-amber-400 text-amber-400'
                  : 'fill-none text-stone-300'
              }
            />
          </button>
        )
      })}
    </div>
  )
}
