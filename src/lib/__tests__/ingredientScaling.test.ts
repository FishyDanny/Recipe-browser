import { formatIngredientQuantity, parseIngredientQuantity, scaleIngredientQuantity } from '../ingredientScaling';

describe('parseIngredientQuantity', () => {
  it.each([
    ['2', 2],
    ['1.5', 1.5],
    ['1/2', 0.5],
    ['1 1/2', 1.5],
    ['2 1/4', 2.25],
    ['1½', 1.5],
    ['¾', 0.75],
    ['2-3', 2],
    [3, 3],
  ])('reads %p as %p', (input, expected) => {
    expect(parseIngredientQuantity(input)).toBeCloseTo(expected);
  });

  it.each(['to taste', '', '1/0', 'a pinch'])('returns null for %p', (input) => {
    expect(parseIngredientQuantity(input)).toBeNull();
  });
});

describe('formatting and scaling', () => {
  it('formats common kitchen fractions', () => {
    expect(formatIngredientQuantity(0.5)).toBe('1/2');
    expect(formatIngredientQuantity(1.75)).toBe('1 3/4');
    expect(formatIngredientQuantity(2)).toBe('2');
  });

  it('scales from the written servings', () => {
    expect(scaleIngredientQuantity('1 1/2', 4, 8)).toBe('3');
    expect(scaleIngredientQuantity('to taste', 4, 8)).toBeNull();
    expect(scaleIngredientQuantity('2', 0, 8)).toBeNull();
  });
});
