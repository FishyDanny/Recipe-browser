import { z } from 'zod';

export const ingredientSchema = z.object({
  name: z.string().min(1),
  quantity: z.string().or(z.number()),
  unit: z.string(),
});

export const instructionSchema = z.object({
  text: z.string().min(1),
  image: z.string().optional(),
});

export const createRecipeSchema = z.object({
  title: z.string().min(3),
  description: z.string().optional(),
  ingredients: z.array(ingredientSchema),
  instructions: z.array(instructionSchema),
  prepTime: z.number().optional(),
  cookTime: z.number().optional(),
  servings: z.number().min(1),
  tags: z.array(z.string()).optional(),
});

export type CreateRecipeInput = z.infer<typeof createRecipeSchema>;
