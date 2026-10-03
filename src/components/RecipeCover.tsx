import Image from 'next/image';

interface RecipeCoverProps {
  title: string;
  /** Short URL for the cover photo (never an inline data URL), or null. */
  src: string | null;
  /** Small line under the title on the fallback card, e.g. "Serves 4". */
  caption?: string;
  size: 'card' | 'hero';
  /** Set on the first visible images so they load early. */
  priority?: boolean;
}

// Social Table tints (terra, sage, sand, blush, ink). Each ink is at least
// 6.5:1 on its paper, so the title and caption read as text.
const CARD_TONES = [
  { paper: '#fdf0eb', ink: '#963823', rule: 'rgba(231, 111, 81, 0.16)' },
  { paper: '#eef8f6', ink: '#134f48', rule: 'rgba(42, 157, 143, 0.16)' },
  { paper: '#fdf1e4', ink: '#7a4314', rule: 'rgba(244, 162, 97, 0.24)' },
  { paper: '#fcf5e1', ink: '#5f4a10', rule: 'rgba(233, 196, 106, 0.32)' },
  { paper: '#eef3f4', ink: '#264653', rule: 'rgba(38, 70, 83, 0.12)' },
];

function toneFor(title: string) {
  let hash = 0;
  for (let i = 0; i < title.length; i += 1) hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
  return CARD_TONES[hash % CARD_TONES.length];
}

/**
 * A recipe's cover. With no photo it draws a ruled index card with the title
 * in the display face, instead of a grey box or a stock photo.
 */
export function RecipeCover({ title, src, caption, size, priority = false }: RecipeCoverProps) {
  // Cards use a 4:3 frame so photos and index cards line up across a row.
  const heightClass = size === 'hero' ? 'h-56 md:h-72' : 'aspect-[4/3]';

  if (src) {
    return (
      <div className={`${heightClass} relative overflow-hidden bg-stone-200`}>
        <Image
          src={src}
          alt=""
          fill
          sizes={size === 'hero' ? '(min-width: 1024px) 896px, 100vw' : '(min-width: 768px) 320px, 100vw'}
          unoptimized
          priority={priority}
          className="object-cover"
        />
      </div>
    );
  }

  const tone = toneFor(title);
  return (
    <div
      className={`${heightClass} relative overflow-hidden`}
      aria-hidden="true"
      style={{
        backgroundColor: tone.paper,
        backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent 27px, ${tone.rule} 27px, ${tone.rule} 28px)`,
      }}
    >
      <span className="absolute top-0 bottom-0 left-8 w-px" style={{ backgroundColor: 'rgba(231, 111, 81, 0.55)' }} />
      <div className="absolute inset-0 flex flex-col justify-center pl-12 pr-6">
        <span
          className={`font-display italic leading-tight ${size === 'hero' ? 'text-4xl md:text-5xl' : 'text-2xl'} line-clamp-3`}
          style={{ color: tone.ink }}
        >
          {title}
        </span>
        {caption && (
          <span className="mt-2 text-xs font-semibold uppercase tracking-wider" style={{ color: tone.ink }}>
            {caption}
          </span>
        )}
      </div>
    </div>
  );
}
