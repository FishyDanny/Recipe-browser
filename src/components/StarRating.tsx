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
    <div className="flex gap-1" role="group" aria-label="Rate this recipe">
      {[1, 2, 3, 4, 5].map((star) => {
        const isFilled = star <= displayRating

        return (
          <button
            key={star}
            type="button"
            onMouseEnter={() => setHoverRating(star)}
            onMouseLeave={() => setHoverRating(null)}
            onClick={() => onChange(rating === star ? null : star)}
            className="transition-transform hover:scale-110 rounded-md p-0.5"
            aria-label={`${star} out of 5${rating === star ? ', selected. Press again to clear' : ''}`}
            aria-pressed={rating === star}
          >
            <Star
              aria-hidden="true"
              size={size}
              className={
                isFilled
                  ? 'fill-amber-500 text-amber-600'
                  : 'fill-none text-stone-400'
              }
            />
          </button>
        )
      })}
    </div>
  )
}
