'use client'

import { Star } from 'lucide-react'
import { useState } from 'react'

interface InteractiveStarRatingProps {
  rating: number | null
  onChange: (rating: number | null) => void
  readOnly?: false
  size?: number
}

interface ReadOnlyStarRatingProps {
  /** The average to show, e.g. 4.5. Stars are filled to the nearest whole star. */
  rating: number | null
  readOnly: true
  size?: number
}

export type StarRatingProps = InteractiveStarRatingProps | ReadOnlyStarRatingProps

function starClass(isFilled: boolean): string {
  return isFilled ? 'fill-amber-500 text-amber-600' : 'fill-none text-stone-400'
}

export function StarRating(props: StarRatingProps) {
  const { rating, size = 28 } = props
  const [hoverRating, setHoverRating] = useState<number | null>(null)

  if (props.readOnly) {
    const filled = Math.round(rating ?? 0)
    // One accessible name for the whole row; the stars themselves are decoration.
    return (
      <span
        role="img"
        aria-label={rating === null ? 'Not rated yet' : `Rated ${rating} out of 5`}
        className="inline-flex gap-0.5"
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <Star key={star} aria-hidden="true" size={size} className={starClass(star <= filled)} />
        ))}
      </span>
    )
  }

  const { onChange } = props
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
            <Star aria-hidden="true" size={size} className={starClass(isFilled)} />
          </button>
        )
      })}
    </div>
  )
}
