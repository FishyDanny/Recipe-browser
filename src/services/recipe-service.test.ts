import { RecipeService } from './recipe-service';
import prisma from '@/lib/prisma';

// Mock nanoid
jest.mock('nanoid', () => ({
  customAlphabet: () => () => 'ABC12345',
}));

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    recipe: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    like: {
      groupBy: jest.fn(),
    },
  },
}));

describe('RecipeService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createRecipe', () => {
    it('should create a recipe with generated import code', async () => {
      const mockUser = { id: 'user-1' };
      const input = {
        title: 'Test Recipe',
        description: 'Test Description',
        ingredients: [{ name: 'Salt', quantity: 1, unit: 'tsp' }],
        instructions: [{ text: 'Mix it' }],
        servings: 4,
      };

      (prisma.recipe.create as jest.Mock).mockResolvedValue({
        id: 'recipe-1',
        ...input,
        ingredients: JSON.stringify(input.ingredients),
        instructions: JSON.stringify(input.instructions),
        importCode: 'ABC12345',
        authorId: mockUser.id,
      });

      const result = await RecipeService.createRecipe(input, mockUser.id);

      expect(prisma.recipe.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          title: input.title,
          importCode: expect.any(String),
        }),
      });

      const callArgs = (prisma.recipe.create as jest.Mock).mock.calls[0][0];
      expect(callArgs.data.importCode).toHaveLength(8);

      expect(result).toHaveProperty('id', 'recipe-1');
    });
  });

  describe('remixRecipe', () => {
    it('should create a remix linked to the parent recipe', async () => {
      const userId = 'user-2';
      const originalRecipe = {
        id: 'original-1',
        title: 'Original Pasta',
        description: 'Original Desc',
        ingredients: '[]',
        instructions: '[]',
        servings: 2,
        importCode: 'OLDCODE1',
      };

      (prisma.recipe.findUnique as jest.Mock)
        .mockResolvedValueOnce(originalRecipe)
        .mockResolvedValueOnce(null);
      (prisma.recipe.create as jest.Mock).mockResolvedValue({
        id: 'remix-1',
        title: 'Remix of Original Pasta',
        parentRecipeId: originalRecipe.id,
      });

      await RecipeService.remixRecipe('original-1', userId);

      expect(prisma.recipe.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          title: 'Remix of Original Pasta',
          parentRecipeId: 'original-1',
          authorId: userId,
          importCode: expect.any(String),
        }),
      });
    });

    it('should throw if original recipe not found', async () => {
      (prisma.recipe.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        RecipeService.remixRecipe('missing-id', 'user-1')
      ).rejects.toThrow('Recipe not found');
    });
  });
});
