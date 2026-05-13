import { z } from 'zod';

const optionalPositiveInteger = z.preprocess((value) => {
  if (value === '' || value === null || value === undefined) {
    return undefined;
  }

  if (typeof value === 'string') {
    return Number(value);
  }

  return value;
}, z.number().int().positive().optional());

export const ingredientSchema = z.object({
  name: z.string().min(1),
  quantity: z.string().or(z.number()),
  unit: z.string().optional(),
});

export const instructionSchema = z.object({
  text: z.string().min(1),
  image: z.string().optional(),
});

export const faqSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});

export const createRecipeSchema = z.object({
  title: z.string().min(3),
  description: z.string().optional(),
  story: z.string().optional(),
  imageUrl: z.string().optional(),
  photos: z.array(z.string()).optional(),
  ingredients: z.array(ingredientSchema),
  instructions: z.array(instructionSchema),
  faqs: z.array(faqSchema).optional(),
  prepTime: optionalPositiveInteger,
  cookTime: optionalPositiveInteger,
  servings: z.preprocess(
    (value) => (typeof value === 'string' ? Number(value) : value),
    z.number().int().min(1)
  ),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
  tags: z.array(z.string()).optional(),
});

export type CreateRecipeInput = z.infer<typeof createRecipeSchema>;
