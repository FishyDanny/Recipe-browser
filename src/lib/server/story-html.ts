import sanitizeHtml from 'sanitize-html';

/**
 * Cleans a recipe story's HTML on the server. Stories come from the Tiptap
 * editor (StarterKit, Underline, TextStyle and Image), so the allowlist is
 * the formatting that editor can produce and nothing else: no scripts, no
 * event handlers, no inline styles, no iframes.
 *
 * Used when a story is saved and again when it is rendered, so stories saved
 * before sanitising moved to the server are cleaned too.
 */

const RASTER_DATA_URL = /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=\s]+$/i;
const LINK_REL = 'noopener noreferrer nofollow';

export const STORY_ALLOWED_TAGS = [
  'p',
  'br',
  'h1',
  'h2',
  'h3',
  'h4',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'del',
  'code',
  'pre',
  'blockquote',
  'ul',
  'ol',
  'li',
  'hr',
  'a',
  'img',
  'span',
];

/** True for an image source a story may show: https, or a PNG, JPEG, GIF, WebP or AVIF data URL. */
export function isAllowedStoryImageSrc(src: string | undefined): boolean {
  if (!src) return false;
  const value = src.trim();
  if (value.toLowerCase().startsWith('data:')) return RASTER_DATA_URL.test(value);
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

const options: sanitizeHtml.IOptions = {
  allowedTags: STORY_ALLOWED_TAGS,
  allowedAttributes: {
    a: ['href', 'title', 'rel', 'target'],
    img: ['src', 'alt', 'title'],
    ol: ['start'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: { img: ['https', 'data'] },
  allowedSchemesAppliedToAttributes: ['href', 'src'],
  allowProtocolRelative: false,
  disallowedTagsMode: 'discard',
  // Drop the contents of these entirely rather than keeping their text.
  nonTextTags: ['script', 'style', 'textarea', 'noscript', 'iframe', 'object', 'embed', 'svg', 'math', 'template'],
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: {
        ...(attribs.href ? { href: attribs.href } : {}),
        ...(attribs.title ? { title: attribs.title } : {}),
        rel: LINK_REL,
        target: '_blank',
      },
    }),
    img: (tagName, attribs) => {
      const { src, ...rest } = attribs;
      return { tagName, attribs: isAllowedStoryImageSrc(src) ? { src: src.trim(), ...rest } : rest };
    },
  },
  // An image whose source was refused is removed rather than left empty.
  exclusiveFilter: (frame) => frame.tag === 'img' && !frame.attribs.src,
};

export function sanitiseStoryHtml(html: string | null | undefined): string {
  if (!html) return '';
  return sanitizeHtml(html, options).trim();
}

/** Sanitised story, or null when nothing readable is left (for example only an empty paragraph). */
export function sanitiseStoryForStorage(html: string | null | undefined): string | null {
  const clean = sanitiseStoryHtml(html);
  const hasText = sanitizeHtml(clean, { allowedTags: [], allowedAttributes: {} }).trim().length > 0;
  const hasImage = /<img\s/i.test(clean);
  return hasText || hasImage ? clean : null;
}
