import { aisleFor, buildShoppingList, groupByAisle, type PlannedRecipe } from '../shopping-list';

describe('aisleFor', () => {
  it.each([
    ['brown onion', 'Fruit and veg'],
    ['garlic cloves', 'Fruit and veg'],
    ['fresh coriander', 'Fruit and veg'],
    ['lamb shanks', 'Meat and seafood'],
    ['chicken thigh fillets', 'Meat and seafood'],
    ['thickened cream', 'Dairy and eggs'],
    ['eggs', 'Dairy and eggs'],
    ['buttermilk', 'Dairy and eggs'],
    ['eggplant', 'Fruit and veg'],
    ['peanut butter', 'Pantry'],
    ['coconut milk', 'Pantry'],
    ['chicken stock', 'Pantry'],
    ['plain flour', 'Pantry'],
    ['rolled oats', 'Pantry'],
    ['tinned tomatoes', 'Pantry'],
    ['frozen peas', 'Frozen'],
    ['sea salt', 'Herbs and spices'],
    ['ground cumin', 'Herbs and spices'],
    ['chilli flakes', 'Herbs and spices'],
    ['sourdough bread', 'Bakery'],
    ['something unusual', 'Other'],
  ])('puts %s in %s', (name, aisle) => {
    expect(aisleFor(name)).toBe(aisle);
  });
});

describe('buildShoppingList', () => {
  const recipe = (recipeId: string, measureSystem: 'metric' | 'us', ingredients: PlannedRecipe['ingredients']): PlannedRecipe => ({
    recipeId,
    measureSystem,
    ingredients,
  });

  it('adds up the same ingredient in the same unit across recipes', () => {
    const list = buildShoppingList([
      recipe('a', 'metric', [{ name: 'Brown onion', quantity: '1' }, { name: 'plain flour', quantity: '150', unit: 'g' }]),
      recipe('b', 'metric', [{ name: 'brown onion', quantity: '2' }, { name: 'Plain flour', quantity: '0.5', unit: 'kg' }]),
    ]);
    const onion = list.find((item) => item.ingredientName === 'Brown onion');
    expect(onion).toMatchObject({ quantity: '3', aisle: 'Fruit and veg', sourceRecipeIds: ['a', 'b'] });
    const flour = list.find((item) => item.ingredientName === 'plain flour');
    expect(flour?.quantity).toBe('650 g');
  });

  it('puts US recipes into Australian measures and names before merging', () => {
    const list = buildShoppingList([
      recipe('us', 'us', [{ name: 'all-purpose flour', quantity: '1', unit: 'cup' }]),
      recipe('au', 'metric', [{ name: 'plain flour', quantity: '100', unit: 'g' }]),
    ]);
    const flour = list.filter((item) => item.ingredientName.toLowerCase() === 'plain flour');
    expect(flour).toHaveLength(1);
    expect(flour[0].quantity).toBe('225 g');
  });

  it('never adds an Australian cup to a US cup', () => {
    // Stock is a liquid with no weight table, so the US cup becomes millilitres.
    const list = buildShoppingList([
      recipe('au', 'metric', [{ name: 'chicken stock', quantity: '2', unit: 'cup' }]),
      recipe('us', 'us', [{ name: 'chicken stock', quantity: '1', unit: 'cup' }]),
    ]);
    const stock = list.filter((item) => item.ingredientName === 'chicken stock');
    expect(stock).toHaveLength(2);
    expect(stock.map((item) => item.quantity).sort()).toEqual(['2 cups', '235 ml'].sort());
    expect(new Set(stock.map((item) => item.mergeKey)).size).toBe(2);
  });

  it('adds millilitres and litres together and names one litre in the singular', () => {
    const list = buildShoppingList([
      recipe('a', 'metric', [{ name: 'beef stock', quantity: '500', unit: 'ml' }]),
      recipe('b', 'metric', [{ name: 'beef stock', quantity: '0.5', unit: 'l' }]),
    ]);
    expect(list).toHaveLength(1);
    expect(list[0].quantity).toBe('1 litre');
  });

  it('keeps amounts it cannot add as notes', () => {
    const list = buildShoppingList([
      recipe('a', 'metric', [{ name: 'salt', quantity: 'to taste' }]),
      recipe('b', 'metric', [{ name: 'salt', quantity: '1', unit: 'tsp' }]),
      recipe('c', 'metric', [{ name: 'salt', quantity: 'to taste' }]),
    ]);
    const salt = list.filter((item) => item.ingredientName === 'salt');
    // "to taste" has no unit and "1 tsp" has one, so they are separate lines.
    expect(salt.map((item) => item.quantity).sort()).toEqual(['1 tsp', 'to taste']);
  });

  it('orders the list by aisle', () => {
    const list = buildShoppingList([
      recipe('a', 'metric', [
        { name: 'salt', quantity: '1', unit: 'tsp' },
        { name: 'lamb shanks', quantity: '4' },
        { name: 'carrot', quantity: '2' },
      ]),
    ]);
    expect(list.map((item) => item.aisle)).toEqual(['Fruit and veg', 'Meat and seafood', 'Herbs and spices']);
  });
});

describe('groupByAisle', () => {
  it('groups by the stored aisle, guessing when there is none', () => {
    const groups = groupByAisle([
      { id: '1', ingredientName: 'milk', quantity: null, isChecked: false, aisle: 'Dairy and eggs' },
      { id: '2', ingredientName: 'carrots', quantity: null, isChecked: false, aisle: null },
      { id: '3', ingredientName: 'cheddar', quantity: null, isChecked: true, aisle: 'not an aisle' },
    ]);
    expect(groups.map((group) => [group.aisle, group.items.map((item) => item.id)])).toEqual([
      ['Fruit and veg', ['2']],
      ['Dairy and eggs', ['1', '3']],
    ]);
  });
});
