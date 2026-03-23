import Link from 'next/link';
import Image from 'next/image';
import { Clock, ChefHat, Heart, Star, MessageCircle } from 'lucide-react';
import { Recipe } from '@prisma/client';
import { parseRecipePhotos, sanitizeImageSrc } from '@/lib/recipeDataSafety';

export interface RecipeWithDetails extends Recipe {
  author: { id?: string; name: string | null; image: string | null };
  _count: { likes: number; favorites: number; comments: number };
  avgRating?: string | null;
}

export function RecipeCard({ recipe }: { recipe: RecipeWithDetails }) {
  const recipeImage = parseRecipePhotos(recipe.photos)[0] ?? null;
  const authorImage = sanitizeImageSrc(recipe.author.image);

  return (
    <div className="block h-full relative">
      <div className="organic-card relative h-full flex flex-col overflow-hidden border border-stone-100/50 group">
        <Link href={`/recipes/${recipe.id}`} className="absolute inset-0 z-10">
          <span className="sr-only">View Recipe</span>
        </Link>
        {/* ... Image Section ... */}
        <div className="h-56 bg-stone-200 relative overflow-hidden">
          {recipeImage ? (
            <Image
              src={recipeImage}
              alt={recipe.title}
              fill
              unoptimized
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-stone-200 to-stone-300 group-hover:scale-105 transition-transform duration-500" />
          )}

          <div className="absolute top-3 right-3 flex gap-2">
            {recipe.avgRating && (
              <span className="bg-amber-400 text-white px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-sm">
                <Star size={12} className="fill-current" />
                {recipe.avgRating}
              </span>
            )}
            <span className="bg-white/90 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-semibold text-stone-600 flex items-center gap-1 shadow-sm">
              <Clock size={12} />
              {recipe.prepTime ? `${recipe.prepTime}m` : 'Quick'}
            </span>
          </div>
        </div>

        <div className="p-5 flex-1 flex flex-col bg-white relative">
          <div className="absolute -top-6 left-5">
            <div className="bg-emerald-50 text-emerald-700 p-2 rounded-xl shadow-sm border border-emerald-100">
              <ChefHat size={20} />
            </div>
          </div>

          <div className="mt-4">
            <h3 className="font-bold text-lg text-stone-800 leading-tight mb-2 group-hover:text-emerald-700 transition-colors">
              {recipe.title}
            </h3>
            <p className="text-stone-500 text-sm line-clamp-2 mb-4">
              {recipe.description}
            </p>
          </div>

          <div className="mt-auto pt-4 border-t border-stone-100 flex items-center justify-between text-xs text-stone-400 font-medium">
            {recipe.author.id ? (
              <div className="relative z-20">
                <Link
                  href={`/user/${recipe.author.id}`}
                  className="flex items-center gap-1 hover:text-emerald-600 transition-colors z-10 relative"
                >
                  {authorImage && (
                    <Image
                      src={authorImage}
                      alt={recipe.author.name || ''}
                      width={20}
                      height={20}
                      unoptimized
                      className="rounded-full object-cover"
                    />
                  )}
                  {recipe.author.name || 'Chef'}
                </Link>
              </div>
            ) : (
              <span className="flex items-center gap-1">
                {recipe.author.name || 'Chef'}
              </span>
            )}
            <div className="flex gap-3 relative z-10">
              <span className="flex items-center gap-1 hover:text-rose-500 transition-colors">
                <Heart
                  size={14}
                  className={recipe._count.likes > 0 ? 'fill-current' : ''}
                />
                {recipe._count.likes}
              </span>
              <span className="flex items-center gap-1 hover:text-amber-500 transition-colors">
                <Star
                  size={14}
                  className={recipe._count.favorites > 0 ? 'fill-current' : ''}
                />
                {recipe._count.favorites}
              </span>
              <span className="flex items-center gap-1 hover:text-blue-500 transition-colors">
                <MessageCircle size={14} />
                {recipe._count.comments}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
