import {
  convertIngredient,
  convertStepText,
  detectMeasureSystem,
  roundToKitchenFraction,
  toAustralianName,
  availableViews,
} from '../measures';

const aussie = { source: 'us' as const, view: 'australian' as const };

describe('convertIngredient, US recipe cooked the Aussie way', () => {
  it('turns US cups of flour into grams and renames the flour', () => {
    const result = convertIngredient({ name: 'all-purpose flour', quantity: 2, unit: 'cup' }, aussie);
    expect(result).toMatchObject({ quantity: '250', unit: 'g', name: 'plain flour', converted: true, renamed: true });
  });

  it('turns US cups of liquid into millilitres, not Australian cups', () => {
    const result = convertIngredient({ name: 'buttermilk', quantity: 2, unit: 'cup' }, aussie);
    // 2 x 236.6 ml = 473 ml, rounded to the nearest 5 ml
    expect(result.quantity).toBe('475');
    expect(result.unit).toBe('ml');
    expect(result.note).toMatch(/lemon juice/);
  });

  it('never shows a US tablespoon as an Australian tablespoon', () => {
    const one = convertIngredient({ name: 'olive oil', quantity: 1, unit: 'tbsp' }, aussie);
    expect(one).toMatchObject({ quantity: '3', unit: 'tsp', equivalent: '15 ml' });

    const two = convertIngredient({ name: 'granulated sugar', quantity: 2, unit: 'tbsp' }, aussie);
    // 2 US tbsp = 29.6 ml = 1 1/2 Australian 20 ml tablespoons
    expect(two).toMatchObject({ quantity: '1 1/2', unit: 'tbsp', name: 'white sugar', equivalent: '30 ml' });
  });

  it('converts sticks of butter and pounds to grams', () => {
    expect(convertIngredient({ name: 'unsalted butter, melted', quantity: '1/2', unit: 'stick' }, aussie)).toMatchObject({
      quantity: '55',
      unit: 'g',
    });
    expect(convertIngredient({ name: 'unsalted butter', quantity: 2, unit: 'stick' }, aussie)).toMatchObject({
      quantity: '225',
      unit: 'g',
    });
    expect(convertIngredient({ name: 'boneless chicken breast', quantity: 1, unit: 'lb' }, aussie)).toMatchObject({
      quantity: '455',
      unit: 'g',
    });
  });

  it('scales before converting', () => {
    const result = convertIngredient({ name: 'all-purpose flour', quantity: 2, unit: 'cup' }, { ...aussie, factor: 2 });
    expect(result).toMatchObject({ quantity: '500', unit: 'g' });
  });

  it('keeps teaspoons, counts and unknown units as written', () => {
    expect(convertIngredient({ name: 'baking powder', quantity: 2, unit: 'tsp' }, aussie)).toMatchObject({
      quantity: '2',
      unit: 'tsp',
      converted: false,
    });
    expect(convertIngredient({ name: 'large eggs', quantity: 2 }, aussie)).toMatchObject({ quantity: '2', unit: '' });
    expect(convertIngredient({ name: 'garlic', quantity: 3, unit: 'clove' }, aussie)).toMatchObject({
      quantity: '3',
      unit: 'cloves',
    });
  });

  it('renames heavy cream, cilantro, scallions and bell pepper', () => {
    expect(convertIngredient({ name: 'heavy cream', quantity: 1, unit: 'cup' }, aussie)).toMatchObject({
      name: 'thickened cream',
      quantity: '235',
      unit: 'ml',
    });
    expect(convertIngredient({ name: 'cilantro, chopped', quantity: '1/2', unit: 'cup' }, aussie).name).toBe(
      'coriander, chopped'
    );
    expect(convertIngredient({ name: 'scallions, sliced', quantity: 4 }, aussie).name).toBe('spring onions, sliced');
    expect(convertIngredient({ name: 'red bell pepper, diced', quantity: 1 }, aussie).name).toBe('red capsicum, diced');
  });

  it('leaves text quantities such as "to taste" alone', () => {
    expect(convertIngredient({ name: 'salt', quantity: 'to taste' }, aussie)).toMatchObject({ quantity: 'to taste' });
  });
});

describe('convertIngredient, other views', () => {
  it('does not touch an Australian recipe shown as written', () => {
    const result = convertIngredient(
      { name: 'plain flour', quantity: 1, unit: 'cup' },
      { source: 'metric', view: 'as-written' }
    );
    expect(result).toMatchObject({ quantity: '1', unit: 'cup', converted: false, renamed: false });
  });

  it('treats an Australian cup as 250 ml when showing US measures', () => {
    const result = convertIngredient({ name: 'milk', quantity: 250, unit: 'ml' }, { source: 'metric', view: 'us' });
    // 250 ml is 1.06 US cups, which rounds to 1 cup on a measuring cup
    expect(result).toMatchObject({ quantity: '1', unit: 'cup' });
  });

  it('shows an Australian tablespoon as 4 US teaspoons', () => {
    const result = convertIngredient({ name: 'golden syrup', quantity: 1, unit: 'tbsp' }, { source: 'metric', view: 'us' });
    expect(result).toMatchObject({ quantity: '4', unit: 'tsp' });
  });

  it('shows grams as pounds and ounces for US cooks', () => {
    expect(convertIngredient({ name: 'lamb', quantity: 1.2, unit: 'kg' }, { source: 'metric', view: 'us' })).toMatchObject({
      quantity: '2 lb 10',
      unit: 'oz',
    });
    expect(convertIngredient({ name: 'butter', quantity: 125, unit: 'g' }, { source: 'metric', view: 'us' })).toMatchObject({
      quantity: '4 1/2',
      unit: 'oz',
    });
  });
});

describe('convertStepText', () => {
  it('converts oven temperatures to Celsius with a fan-forced figure', () => {
    expect(convertStepText('Heat the oven to 350°F.', aussie)).toBe('Heat the oven to 180°C (160°C fan-forced).');
    expect(convertStepText('Bake at 375 degrees F for 20 minutes.', aussie)).toBe(
      'Bake at 190°C (170°C fan-forced) for 20 minutes.'
    );
    expect(convertStepText('Keep warm at 200F.', aussie)).toBe('Keep warm at 90°C.');
  });

  it('converts tin sizes and swaps US kitchen words', () => {
    expect(convertStepText('Grease a 9x13 inch baking dish.', aussie)).toBe('Grease a 23 x 33 cm baking dish.');
    expect(convertStepText('Heat a nonstick skillet and line a cookie sheet with parchment paper.', aussie)).toBe(
      'Heat a non-stick frying pan and line a baking tray with baking paper.'
    );
    expect(convertStepText('Scatter over the cilantro.', aussie)).toBe('Scatter over the coriander.');
    expect(convertStepText('Pour in 1/4 cup of batter per pancake.', aussie)).toBe('Pour in 60 ml of batter per pancake.');
  });

  it('converts Celsius to Fahrenheit for the US view of an Australian recipe', () => {
    expect(convertStepText('Heat the oven to 180°C (160°C fan-forced).', { source: 'metric', view: 'us' })).toBe(
      'Heat the oven to 350°F (325°F fan-forced).'
    );
  });

  it('leaves steps alone when shown as written', () => {
    const step = 'Heat the oven to 350°F and grab the skillet.';
    expect(convertStepText(step, { source: 'us', view: 'as-written' })).toBe(step);
  });
});

describe('helpers', () => {
  it('matches longer phrases before shorter ones and keeps capitals', () => {
    expect(toAustralianName('Heavy whipping cream')).toEqual({ name: 'Thickened cream', renamed: true });
    expect(toAustralianName('zucchini')).toEqual({ name: 'zucchini', renamed: false });
  });

  it('rounds to quarters and thirds', () => {
    expect(roundToKitchenFraction(1.06)).toBe(1);
    expect(roundToKitchenFraction(0.35)).toBeCloseTo(1 / 3);
    expect(roundToKitchenFraction(1.7)).toBeCloseTo(1 + 2 / 3);
  });

  it('detects a US recipe from sticks, US names and Fahrenheit', () => {
    expect(
      detectMeasureSystem(
        [
          { name: 'all-purpose flour', quantity: 2, unit: 'cup' },
          { name: 'butter', quantity: 1, unit: 'stick' },
        ],
        ['Bake at 350°F.']
      )
    ).toBe('us');
    expect(
      detectMeasureSystem([{ name: 'plain flour', quantity: 1, unit: 'cup' }], ['Bake at 180°C.'])
    ).toBe('metric');
  });

  it('offers the Aussie view first for US recipes after the original', () => {
    expect(availableViews('us').map((option) => option.view)).toEqual(['as-written', 'australian']);
    expect(availableViews('metric').map((option) => option.view)).toEqual(['as-written', 'us']);
  });
});
