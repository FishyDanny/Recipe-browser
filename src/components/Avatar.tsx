import Image from 'next/image';
import { sanitizeImageSrc } from '@/lib/recipeDataSafety';

interface AvatarProps {
  name: string | null | undefined;
  image?: string | null;
  /** Pixel size of the circle. */
  size?: number;
  className?: string;
}

const AVATAR_TONES = [
  'bg-tomato-100 text-tomato-800',
  'bg-emerald-100 text-emerald-800',
  'bg-amber-100 text-amber-900',
  'bg-stone-200 text-stone-800',
];

export function getInitials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].charAt(0).toUpperCase();
  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
}

function toneFor(name: string | null | undefined): string {
  const text = name ?? '';
  let total = 0;
  for (let i = 0; i < text.length; i += 1) total += text.charCodeAt(i);
  return AVATAR_TONES[total % AVATAR_TONES.length];
}

/**
 * Round avatar. Shows the person's own uploaded photo when there is one,
 * otherwise their initials. The wrapper is `relative` so a `fill` image can
 * never escape it and cover the page.
 */
export function Avatar({ name, image, size = 40, className = '' }: AvatarProps) {
  const src = sanitizeImageSrc(image);
  const fontSize = Math.max(11, Math.round(size * 0.4));

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold ${toneFor(name)} ${className}`}
      style={{ width: size, height: size, fontSize }}
      aria-hidden="true"
    >
      {src ? (
        <Image src={src} alt="" fill sizes={`${size}px`} unoptimized className="object-cover" />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}
