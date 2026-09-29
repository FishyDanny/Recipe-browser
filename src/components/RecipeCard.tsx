import Link from 'next/link'
import { Clock, Heart, Star, MessageCircle, GitFork } from 'lucide-react'
import { coverImageFor } from '@/lib/recipeDataSafety'
import { Avatar } from './Avatar'
import { RecipeCover } from './RecipeCover'

/** The fields a recipe card needs. Rendered on the server only. */
export interface RecipeWithDetails {
  id: string
  slug: string
  title: string
  description: string
  prepTime: number | null
  cookTime?: number | null
  servings?: number | null
  difficulty?: 'Easy' | 'Medium' | 'Hard' | null
  measureSystem?: 'metric' | 'us'
  parentRecipeId?: string | null
  photos: string | null
  author: { id?: string; name: string | null; image: string | null }
  _count: { likes: number; favorites: number; comments: number }
  avgRating?: string | null
}

function formatMinutes(total: number): string {
  if (total < 60) return `${total} min`
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  return minutes ? `${hours} h ${minutes} min` : `${hours} h`
}

export function RecipeCard({ recipe, priority = false }: { recipe: RecipeWithDetails; priority?: boolean }) {
  const totalMinutes = (recipe.prepTime || 0) + (recipe.cookTime || 0)
  const caption = [recipe.servings ? `Serves ${recipe.servings}` : null, totalMinutes > 0 ? formatMinutes(totalMinutes) : null]
    .filter(Boolean)
    .join(' · ')
  const hasActivity = recipe._count.likes + recipe._count.favorites + recipe._count.comments > 0

  return (
    <article className="organic-card relative h-full flex flex-col overflow-hidden border border-stone-200 group">
      <RecipeCover title={recipe.title} src={coverImageFor(recipe.id, recipe.photos)} caption={caption} size="card" priority={priority} />

      <div className="p-5 flex-1 flex flex-col bg-white">
        <div className="flex flex-wrap gap-2 mb-2 text-xs font-semibold">
          {recipe.measureSystem === 'us' && (
            <span className="px-2 py-0.5 rounded-full bg-tomato-50 text-tomato-800 border border-tomato-200">US cups</span>
          )}
          {recipe.parentRecipeId && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
              <GitFork size={12} aria-hidden="true" /> Remix
            </span>
          )}
          {recipe.difficulty && (
            <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 border border-stone-200">{recipe.difficulty}</span>
          )}
        </div>

        <h3 className="font-bold text-xl text-stone-900 leading-snug mb-1">
          <Link
            href={`/recipes/${recipe.slug}`}
            className="after:absolute after:inset-0 after:content-[''] group-hover:text-tomato-700 transition-colors"
          >
            {recipe.title}
          </Link>
        </h3>
        <p className="text-stone-600 text-sm line-clamp-2 mb-4">{recipe.description}</p>

        <div className="mt-auto pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-sm text-stone-600">
          <span className="flex items-center gap-2">
            <Avatar name={recipe.author.name} image={recipe.author.image} size={24} />
            <span className="truncate max-w-[11rem]">{recipe.author.name || 'A home cook'}</span>
          </span>
          <span className="flex items-center gap-3 shrink-0">
            {totalMinutes > 0 && (
              <span className="flex items-center gap-1">
                <Clock size={14} aria-hidden="true" />
                <span className="sr-only">Total time </span>
                {formatMinutes(totalMinutes)}
              </span>
            )}
            {recipe.avgRating && (
              <span className="flex items-center gap-1">
                <Star size={14} className="fill-amber-500 text-amber-500" aria-hidden="true" />
                <span className="sr-only">Rated </span>
                {recipe.avgRating}
              </span>
            )}
            {hasActivity && (
              <>
                <span className="flex items-center gap-1">
                  <Heart size={14} aria-hidden="true" />
                  <span className="sr-only">Likes </span>
                  {recipe._count.likes}
                </span>
                <span className="flex items-center gap-1">
                  <MessageCircle size={14} aria-hidden="true" />
                  <span className="sr-only">Comments </span>
                  {recipe._count.comments}
                </span>
              </>
            )}
          </span>
        </div>
      </div>
    </article>
  )
}
