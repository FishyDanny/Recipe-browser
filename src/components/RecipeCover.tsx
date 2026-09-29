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

const CARD_TONES = [
  { paper: '#fbf1e6', ink: '#742c1c', rule: 'rgba(184, 71, 43, 0.14)' },
  { paper: '#eef5f1', ink: '#164533', rule: 'rgba(35, 105, 77, 0.14)' },
  { paper: '#fbf4dc', ink: '#5c4413', rule: 'rgba(146, 110, 20, 0.16)' },
  { paper: '#f6e7e3', ink: '#632a22', rule: 'rgba(150, 56, 35, 0.14)' },
  { paper: '#f1ece4', ink: '#2e2620', rule: 'rgba(84, 72, 61, 0.14)' },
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
  const heightClass = size === 'hero' ? 'h-56 md:h-72' : 'h-44';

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
      <span className="absolute top-0 bottom-0 left-8 w-px" style={{ backgroundColor: 'rgba(184, 71, 43, 0.45)' }} />
      <div className="absolute inset-0 flex flex-col justify-center pl-12 pr-6">
        <span
          className={`font-display italic leading-tight ${size === 'hero' ? 'text-4xl md:text-5xl' : 'text-2xl'} line-clamp-3`}
          style={{ color: tone.ink }}
        >
          {title}
        </span>
        {caption && (
          <span className="mt-2 text-xs font-semibold uppercase tracking-wider" style={{ color: tone.ink, opacity: 0.8 }}>
            {caption}
          </span>
        )}
      </div>
    </div>
  );
}
