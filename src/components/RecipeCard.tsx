'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ChefHat, Heart } from 'lucide-react'
import { Recipe } from '@prisma/client'
import { parseRecipePhotos, sanitizeImageSrc } from '@/lib/recipeDataSafety'
import { StarRating } from '@/components/StarRating'

export interface RecipeWithDetails extends Recipe {
  author: { id?: string; name: string | null; image: string | null }
  _count: { likes: number; favorites: number; comments: number }
  avgRating?: string | null
}

export function RecipeCard({ recipe }: { recipe: RecipeWithDetails }) {
  const [imageError, setImageError] = useState(false)
  const recipeImage = parseRecipePhotos(recipe.photos)[0] ?? null
  const authorImage = sanitizeImageSrc(recipe.author.image)

  return (
    <div className="block h-full relative">
      <div className="bg-white rounded-3xl border border-[#E76F51]/10 overflow-hidden group h-full flex flex-col hover:shadow-md transition-shadow">
        <Link href={`/recipes/${recipe.slug}`} className="absolute inset-0 z-10">
          <span className="sr-only">View Recipe</span>
        </Link>
        <div className="aspect-[4/3] bg-stone-200 relative overflow-hidden shrink-0">
          {recipeImage && !imageError ? (
            <Image
              src={recipeImage}
              alt={recipe.title}
              fill
              unoptimized
              className="object-cover group-hover:scale-105 transition-transform duration-500"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#FFFCF8] to-[#F4A261]/20 group-hover:scale-105 transition-transform duration-500" />
          )}

          {/* Floating Save Button */}
          <button className="absolute bottom-4 right-4 w-12 h-12 bg-white/90 backdrop-blur rounded-full flex items-center justify-center text-[#E76F51] shadow-lg hover:scale-110 transition z-20 hover:text-white hover:bg-[#E76F51]">
            <Heart size={20} className={recipe._count.favorites > 0 ? 'fill-current' : ''} />
          </button>
        </div>

        <div className="p-6 flex-1 flex flex-col bg-white">
          <div className="text-[#2A9D8F] text-xs font-bold uppercase tracking-wider mb-2">
            {recipe.difficulty || 'Recipe'}
          </div>
          
          <h3 className="font-serif text-2xl text-[#264653] leading-tight mb-2 group-hover:text-[#E76F51] transition-colors line-clamp-2">
            {recipe.title}
          </h3>
          <p className="text-[#264653]/60 text-sm line-clamp-2 mb-4">
            {recipe.description}
          </p>

          {recipe.avgRating && (
            <div className="flex items-center gap-1.5 mb-4">
              <StarRating
                rating={Math.round(Number(recipe.avgRating))}
                readOnly
                size={14}
              />
              <span className="text-xs text-stone-500">{recipe.avgRating}/5</span>
            </div>
          )}

          <div className="mt-auto pt-4 border-t border-[#E76F51]/10 flex items-center justify-between">
            {recipe.author.id ? (
              <div className="relative z-20">
                <Link
                  href={`/user/${recipe.author.id}`}
                  className="flex items-center gap-3 hover:text-[#E76F51] transition-colors duration-150 relative z-10"
                >
                  {authorImage ? (
                    <Image
                      src={authorImage}
                      alt={recipe.author.name || ''}
                      width={32}
                      height={32}
                      unoptimized
                      className="rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-stone-200 flex items-center justify-center text-[#264653]">
                      <ChefHat size={14} />
                    </div>
                  )}
                  <span className="text-sm font-medium text-[#264653]">{recipe.author.name || 'Chef'}</span>
                </Link>
              </div>
            ) : (
              <span className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-stone-200 flex items-center justify-center text-[#264653]">
                  <ChefHat size={14} />
                </div>
                <span className="text-sm font-medium text-[#264653]">{recipe.author.name || 'Chef'}</span>
              </span>
            )}
            
            <div className="flex items-center gap-2 relative z-20">
              <span className="bg-[#E76F51]/10 text-[#E76F51] px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                <Heart size={12} className="fill-current" />
                {recipe._count.likes + recipe._count.favorites}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
