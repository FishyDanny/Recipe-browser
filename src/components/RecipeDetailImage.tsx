'use client';

import Image from 'next/image';
import { useState } from 'react';

interface RecipeDetailImageProps {
  src: string | null;
  alt: string;
}

export function RecipeDetailImage({ src, alt }: RecipeDetailImageProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="h-64 md:h-80 bg-stone-200 relative">
      {src && !imageError ? (
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          className="object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-stone-200 to-stone-300 flex items-center justify-center text-stone-400">
          [Recipe Image]
        </div>
      )}
    </div>
  );
}