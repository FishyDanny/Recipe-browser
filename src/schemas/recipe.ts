import { z } from 'zod';
import { sanitizeImageSrc } from '@/lib/recipeDataSafety';
import {
  IMAGE_TOO_LARGE_MESSAGE,
  MAX_COMMENT_PHOTOS,
  MAX_IMAGE_DATA_URL_LENGTH,
  MAX_RECIPE_PHOTOS,
} from '@/lib/image-limits';

const optionalPositiveInteger = z.preprocess((value) => {
  if (value === '' || value === null || value === undefined) {
    return undefined;
  }

  if (typeof value === 'string') {
    return Number(value);
  }

  return value;
}, z.number().int().positive().max(10_000).optional());

/** A photo: an https URL or an image data URL under the size cap. */
export const imageSourceSchema = z
  .string()
  .max(MAX_IMAGE_DATA_URL_LENGTH, IMAGE_TOO_LARGE_MESSAGE)
  .refine((value) => sanitizeImageSrc(value) !== null, 'Photos must be an image upload or a web address.');

const optionalImageSource = z.preprocess(
  (value) => (value === '' || value === null ? undefined : value),
  imageSourceSchema.optional()
);

export const ingredientSchema = z.object({
  name: z.string().trim().min(1).max(200),
  quantity: z.union([z.string().max(40), z.number().finite()]),
  unit: z.string().max(30).optional(),
});

export const instructionSchema = z.object({
  text: z.string().trim().min(1).max(3000),
  image: optionalImageSource,
});

export const faqSchema = z.object({
  question: z.string().trim().min(1).max(300),
  answer: z.string().trim().min(1).max(2000),
});

export const createRecipeSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().max(2000).optional(),
  story: z.string().max(50_000).optional(),
  imageUrl: optionalImageSource,
  photos: z.array(imageSourceSchema).max(MAX_RECIPE_PHOTOS).optional(),
  ingredients: z.array(ingredientSchema).max(100),
  instructions: z.array(instructionSchema).max(60),
  faqs: z.array(faqSchema).max(20).optional(),
  prepTime: optionalPositiveInteger,
  cookTime: optionalPositiveInteger,
  servings: z.preprocess(
    (value) => (typeof value === 'string' ? Number(value) : value),
    z.number().int().min(1).max(99)
  ),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
  measureSystem: z.enum(['metric', 'us']).optional(),
  remixNote: z.string().max(280).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
});

/** Editing sends the whole recipe again, so it uses the same rules as creating. */
export const updateRecipeSchema = createRecipeSchema;

export const commentSchema = z
  .object({
    content: z.string().max(2000).optional(),
    rating: z.number().int().min(1).max(5).nullable().optional(),
    photos: z.array(imageSourceSchema).max(MAX_COMMENT_PHOTOS).optional(),
  })
  .refine(
    (value) => Boolean(value.content?.trim()) || value.rating != null || (value.photos?.length ?? 0) > 0,
    'Write a comment, pick a rating or add a photo.'
  );

export type CreateRecipeInput = z.infer<typeof createRecipeSchema>;
export type CommentInput = z.infer<typeof commentSchema>;
