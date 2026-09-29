export interface SafeRecipeIngredient {
  name: string;
  quantity: string | number;
  unit?: string;
}

export interface SafeRecipeInstruction {
  text: string;
  image?: string;
}

export interface SafeRecipeFaq {
  question: string;
  answer: string;
}

const ALLOWED_IMAGE_PROTOCOLS = new Set(['http:', 'https:']);
const DATA_IMAGE_PATTERN =
  /^data:image\/[a-z0-9.+-]+(?:;[a-z0-9-]+=[a-z0-9-]+)*(?:;base64)?,/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseJsonArray(value: string | null | undefined): unknown[] {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function sanitizeImageSrc(value: unknown): string | null {
  const src = toNonEmptyString(value);
  if (!src) {
    return null;
  }

  if (DATA_IMAGE_PATTERN.test(src)) {
    return src;
  }

  try {
    const parsedUrl = new URL(src);
    return ALLOWED_IMAGE_PROTOCOLS.has(parsedUrl.protocol) ? src : null;
  } catch {
    return null;
  }
}

export function parseRecipePhotos(
  value: string | null | undefined
): string[] {
  const parsed = parseJsonArray(value);

  return parsed
    .map((photo) => sanitizeImageSrc(photo))
    .filter((photo): photo is string => photo !== null);
}

/**
 * The cover image URL to use in lists and cards. Uploaded photos are data
 * URLs that can be megabytes long, so lists link to the cover route instead
 * of embedding them in the HTML.
 */
export function coverImageFor(recipeId: string, photos: string | null | undefined): string | null {
  const first = parseRecipePhotos(photos)[0];
  if (!first) return null;
  return first.startsWith('data:') ? `/api/recipes/${recipeId}/cover` : first;
}

export function parseRecipeIngredients(
  value: string | null | undefined
): SafeRecipeIngredient[] {
  const parsed = parseJsonArray(value);

  return parsed
    .map((entry) => {
      if (!isRecord(entry)) {
        return null;
      }

      const name = toNonEmptyString(entry.name);
      if (!name) {
        return null;
      }

      const quantityValue = entry.quantity;
      let quantity: string | number;
      if (typeof quantityValue === 'number' && Number.isFinite(quantityValue)) {
        quantity = quantityValue;
      } else {
        const quantityString = toNonEmptyString(quantityValue);
        if (!quantityString) {
          return null;
        }
        quantity = quantityString;
      }

      const unit = toNonEmptyString(entry.unit) ?? undefined;

      return unit ? { name, quantity, unit } : { name, quantity };
    })
    .filter((ingredient): ingredient is SafeRecipeIngredient => ingredient !== null);
}

export function parseRecipeInstructions(
  value: string | null | undefined
): SafeRecipeInstruction[] {
  const parsed = parseJsonArray(value);

  return parsed
    .map((entry) => {
      if (typeof entry === 'string') {
        const text = toNonEmptyString(entry);
        return text ? { text } : null;
      }

      if (!isRecord(entry)) {
        return null;
      }

      const text = toNonEmptyString(entry.text);
      if (!text) {
        return null;
      }

      const image = sanitizeImageSrc(entry.image);
      return image ? { text, image } : { text };
    })
    .filter((instruction): instruction is SafeRecipeInstruction => instruction !== null);
}

export function parseRecipeFaqs(value: string | null | undefined): SafeRecipeFaq[] {
  const parsed = parseJsonArray(value);

  return parsed
    .map((entry) => {
      if (!isRecord(entry)) {
        return null;
      }

      const question = toNonEmptyString(entry.question);
      const answer = toNonEmptyString(entry.answer);

      if (!question || !answer) {
        return null;
      }

      return { question, answer };
    })
    .filter((faq): faq is SafeRecipeFaq => faq !== null);
}

export function parsePositiveIntegerParam(
  value: string | null,
  defaultValue: number,
  min = 1,
  max = Number.MAX_SAFE_INTEGER
): number {
  if (!value) {
    return defaultValue;
  }

  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    return defaultValue;
  }

  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < min) {
    return defaultValue;
  }

  return Math.min(parsed, max);
}
