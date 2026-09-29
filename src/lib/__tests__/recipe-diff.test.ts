import { diffIngredients, diffRecipes, diffSteps, summariseDiff, type DiffableRecipe } from '../recipe-diff';

const nans: DiffableRecipe = {
  title: "Nan's Lamb Shanks",
  servings: 4,
  prepTime: 25,
  cookTime: 150,
  measureSystem: 'metric',
  ingredients: [
    { name: 'lamb shanks', quantity: 4 },
    { name: 'garlic', quantity: 3, unit: 'clove' },
    { name: 'beef stock', quantity: 500, unit: 'ml' },
    { name: 'brown sugar', quantity: 1, unit: 'tsp' },
  ],
  instructions: ['Heat the oven to 160°C.', 'Brown the shanks.', 'Bake for 2 hours.'],
};

const kates: DiffableRecipe = {
  title: "Kate's Slow-Cooker Lamb Shanks",
  servings: 4,
  prepTime: 20,
  cookTime: 480,
  measureSystem: 'metric',
  ingredients: [
    { name: 'Lamb shanks', quantity: 4 },
    { name: 'garlic', quantity: 5, unit: 'clove' },
    { name: 'beef stock', quantity: 250, unit: 'ml' },
    { name: 'washed potatoes, halved', quantity: 500, unit: 'g' },
  ],
  instructions: ['Brown the shanks.', 'Cook on low for 8 hours.'],
};

describe('diffIngredients', () => {
  it('marks same, changed, added and removed ingredients, matching names loosely', () => {
    const changes = diffIngredients(nans.ingredients, kates.ingredients);
    expect(changes).toEqual([
      { kind: 'same', name: 'Lamb shanks', before: '4', after: '4' },
      { kind: 'changed', name: 'garlic', before: '3 cloves', after: '5 cloves' },
      { kind: 'changed', name: 'beef stock', before: '500 ml', after: '250 ml' },
      { kind: 'added', name: 'washed potatoes, halved', after: '500 g' },
      { kind: 'removed', name: 'brown sugar', before: '1 tsp' },
    ]);
  });

  it('handles the same ingredient listed twice', () => {
    const changes = diffIngredients(
      [{ name: 'butter', quantity: 50, unit: 'g' }, { name: 'butter', quantity: 20, unit: 'g' }],
      [{ name: 'butter', quantity: 50, unit: 'g' }]
    );
    expect(changes.map((change) => change.kind)).toEqual(['same', 'removed']);
  });
});

describe('diffSteps', () => {
  it('keeps shared steps in order and shows removed, changed and added ones', () => {
    expect(diffSteps(nans.instructions, kates.instructions)).toEqual([
      { kind: 'removed', text: 'Heat the oven to 160°C.' },
      { kind: 'same', text: 'Brown the shanks.' },
      { kind: 'changed', text: 'Cook on low for 8 hours.', before: 'Bake for 2 hours.' },
    ]);
    expect(diffSteps(['Stir.'], ['Stir.', 'Serve with crusty bread.'])).toEqual([
      { kind: 'same', text: 'Stir.' },
      { kind: 'added', text: 'Serve with crusty bread.' },
    ]);
  });

  it('pairs a reworded step with the one it replaced', () => {
    expect(
      diffSteps(
        ['Toss the shanks in the flour with a good pinch of salt and pepper.'],
        ['Toss the shanks in the flour with salt and pepper.']
      )
    ).toEqual([
      {
        kind: 'changed',
        text: 'Toss the shanks in the flour with salt and pepper.',
        before: 'Toss the shanks in the flour with a good pinch of salt and pepper.',
      },
    ]);
  });

  it('ignores case and punctuation differences', () => {
    expect(diffSteps(['Stir well.'], ['stir well'])).toEqual([{ kind: 'same', text: 'stir well' }]);
  });
});

describe('diffRecipes', () => {
  it('lists changed details and counts, and summarises in plain English', () => {
    const diff = diffRecipes(nans, kates);
    expect(diff.details).toEqual([
      { label: 'Name', before: "Nan's Lamb Shanks", after: "Kate's Slow-Cooker Lamb Shanks" },
      { label: 'Prep time', before: '25 min', after: '20 min' },
      { label: 'Cook time', before: '2 h 30 min', after: '8 h' },
    ]);
    expect(diff.counts).toEqual({
      ingredientsAdded: 1,
      ingredientsRemoved: 1,
      ingredientsChanged: 2,
      stepsAdded: 0,
      stepsRemoved: 1,
      stepsChanged: 1,
    });
    expect(summariseDiff(diff)).toBe(
      '1 ingredient added, 1 ingredient removed, 2 amounts changed, 1 step reworded, 1 step dropped, name, prep time, cook time changed'
    );
  });

  it('reports no changes for an untouched remix', () => {
    const diff = diffRecipes(nans, { ...nans });
    expect(summariseDiff(diff)).toBe('No changes yet');
  });
});
