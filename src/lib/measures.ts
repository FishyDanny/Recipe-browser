/**
 * "Cook it the Aussie way": converts recipe quantities between Australian and
 * US kitchen measures, and swaps US ingredient names for the ones on
 * Australian supermarket shelves.
 *
 * The key fact: a cup is 250 ml in Australia but about 237 ml in the US, and
 * an Australian tablespoon is 20 ml (4 teaspoons) against the US 15 ml
 * (3 teaspoons). The unit alone is ambiguous, so every recipe records which
 * system it was written in (`MeasureSystem`) and conversion starts from that.
 *
 * Quantities are scaled first, then converted, then rounded to amounts a home
 * cook can actually measure.
 */
import { parseIngredientQuantity, formatIngredientQuantity } from './ingredientScaling';

export type MeasureSystem = 'metric' | 'us';
export type MeasureView = 'as-written' | 'australian' | 'us';

export interface IngredientInput {
  name: string;
  quantity: string | number;
  unit?: string;
}

export interface DisplayIngredient {
  /** Formatted amount, or '' when there is nothing to show. */
  quantity: string;
  /** Unit label, already pluralised, or ''. */
  unit: string;
  name: string;
  /** Metric equivalent shown beside a converted spoon measure, e.g. "30 ml". */
  equivalent?: string;
  /** Shopping or substitution tip, e.g. where to find buttermilk. */
  note?: string;
  /** True when the amount or unit changed from how it was written. */
  converted: boolean;
  /** True when the ingredient name was swapped for the Australian one. */
  renamed: boolean;
  originalName: string;
}

export interface ConversionOptions {
  source: MeasureSystem;
  view: MeasureView;
  /** Multiplier from servings scaling, 1 for the recipe as written. */
  factor?: number;
}

export const ML_PER_CUP: Record<MeasureSystem, number> = { metric: 250, us: 236.588 };
export const ML_PER_TBSP: Record<MeasureSystem, number> = { metric: 20, us: 14.787 };
export const ML_PER_TSP = 5;
const GRAMS_PER_OZ = 28.3495;
const GRAMS_PER_LB = 453.592;
const GRAMS_PER_STICK_BUTTER = 113.4;
const ML_PER_FL_OZ = 29.5735;
const ML_PER_US_PINT = 473.176;
const ML_PER_US_QUART = 946.353;
const ML_PER_US_GALLON = 3785.41;

type UnitKind = 'mass' | 'volume' | 'cup' | 'tbsp' | 'tsp' | 'stick' | 'count' | 'other';

interface NormalisedUnit {
  kind: UnitKind;
  /** Grams or millilitres per one of this unit, for mass and volume units. */
  factor?: number;
  label: string;
}

const UNIT_ALIASES: Record<string, NormalisedUnit> = {
  g: { kind: 'mass', factor: 1, label: 'g' },
  gram: { kind: 'mass', factor: 1, label: 'g' },
  grams: { kind: 'mass', factor: 1, label: 'g' },
  kg: { kind: 'mass', factor: 1000, label: 'kg' },
  kilogram: { kind: 'mass', factor: 1000, label: 'kg' },
  kilograms: { kind: 'mass', factor: 1000, label: 'kg' },
  oz: { kind: 'mass', factor: GRAMS_PER_OZ, label: 'oz' },
  ounce: { kind: 'mass', factor: GRAMS_PER_OZ, label: 'oz' },
  ounces: { kind: 'mass', factor: GRAMS_PER_OZ, label: 'oz' },
  lb: { kind: 'mass', factor: GRAMS_PER_LB, label: 'lb' },
  lbs: { kind: 'mass', factor: GRAMS_PER_LB, label: 'lb' },
  pound: { kind: 'mass', factor: GRAMS_PER_LB, label: 'lb' },
  pounds: { kind: 'mass', factor: GRAMS_PER_LB, label: 'lb' },
  ml: { kind: 'volume', factor: 1, label: 'ml' },
  millilitre: { kind: 'volume', factor: 1, label: 'ml' },
  millilitres: { kind: 'volume', factor: 1, label: 'ml' },
  milliliter: { kind: 'volume', factor: 1, label: 'ml' },
  milliliters: { kind: 'volume', factor: 1, label: 'ml' },
  l: { kind: 'volume', factor: 1000, label: 'l' },
  litre: { kind: 'volume', factor: 1000, label: 'l' },
  litres: { kind: 'volume', factor: 1000, label: 'l' },
  liter: { kind: 'volume', factor: 1000, label: 'l' },
  liters: { kind: 'volume', factor: 1000, label: 'l' },
  'fl-oz': { kind: 'volume', factor: ML_PER_FL_OZ, label: 'fl oz' },
  'fl oz': { kind: 'volume', factor: ML_PER_FL_OZ, label: 'fl oz' },
  floz: { kind: 'volume', factor: ML_PER_FL_OZ, label: 'fl oz' },
  pint: { kind: 'volume', factor: ML_PER_US_PINT, label: 'pint' },
  pints: { kind: 'volume', factor: ML_PER_US_PINT, label: 'pint' },
  pnt: { kind: 'volume', factor: ML_PER_US_PINT, label: 'pint' },
  quart: { kind: 'volume', factor: ML_PER_US_QUART, label: 'quart' },
  quarts: { kind: 'volume', factor: ML_PER_US_QUART, label: 'quart' },
  qt: { kind: 'volume', factor: ML_PER_US_QUART, label: 'quart' },
  gal: { kind: 'volume', factor: ML_PER_US_GALLON, label: 'gallon' },
  gallon: { kind: 'volume', factor: ML_PER_US_GALLON, label: 'gallon' },
  gallons: { kind: 'volume', factor: ML_PER_US_GALLON, label: 'gallon' },
  cup: { kind: 'cup', label: 'cup' },
  cups: { kind: 'cup', label: 'cup' },
  tbsp: { kind: 'tbsp', label: 'tbsp' },
  tbs: { kind: 'tbsp', label: 'tbsp' },
  tablespoon: { kind: 'tbsp', label: 'tbsp' },
  tablespoons: { kind: 'tbsp', label: 'tbsp' },
  tsp: { kind: 'tsp', label: 'tsp' },
  teaspoon: { kind: 'tsp', label: 'tsp' },
  teaspoons: { kind: 'tsp', label: 'tsp' },
  stick: { kind: 'stick', label: 'stick' },
  sticks: { kind: 'stick', label: 'stick' },
  piece: { kind: 'count', label: '' },
  pieces: { kind: 'count', label: '' },
  whole: { kind: 'count', label: '' },
  universal: { kind: 'count', label: '' },
};

const PLURAL_LABELS: Record<string, string> = {
  cup: 'cups',
  stick: 'sticks',
  pint: 'pints',
  quart: 'quarts',
  gallon: 'gallons',
  clove: 'cloves',
  can: 'cans',
  tin: 'tins',
  slice: 'slices',
  sprig: 'sprigs',
  bunch: 'bunches',
  pinch: 'pinches',
  rasher: 'rashers',
};

export function normaliseUnit(unit: string | undefined): NormalisedUnit {
  const raw = (unit ?? '').trim();
  if (!raw) return { kind: 'count', label: '' };
  const known = UNIT_ALIASES[raw.toLowerCase()];
  return known ?? { kind: 'other', label: raw };
}

export function pluralise(label: string, amount: number): string {
  if (!label || amount <= 1) return label;
  return PLURAL_LABELS[label] ?? label;
}

/**
 * Grams per US cup for common dry ingredients, checked longest phrase first.
 * Used to turn US cup measures into weights, which is how Australian bakers
 * get reliable results.
 */
const GRAMS_PER_US_CUP: Array<[string, number]> = [
  ['all-purpose flour', 125],
  ['all purpose flour', 125],
  ['self-rising flour', 125],
  ['self-raising flour', 125],
  ['whole wheat flour', 120],
  ['wholemeal flour', 120],
  ['bread flour', 130],
  ['plain flour', 125],
  ['cake flour', 115],
  ['flour', 125],
  ["confectioners' sugar", 120],
  ['confectioners sugar', 120],
  ['powdered sugar', 120],
  ['icing sugar', 120],
  ['light brown sugar', 220],
  ['dark brown sugar', 220],
  ['brown sugar', 220],
  ['granulated sugar', 200],
  ['caster sugar', 200],
  ['white sugar', 200],
  ['sugar', 200],
  ['rolled oats', 90],
  ['oats', 90],
  ['cocoa', 85],
  ['butter', 227],
  ['chocolate chips', 170],
  ['choc chips', 170],
  ['desiccated coconut', 80],
  ['shredded coconut', 80],
  ['parmesan', 90],
  ['cheese', 100],
  ['breadcrumbs', 110],
  ['walnuts', 115],
  ['pecans', 110],
  ['almonds', 140],
  ['cornstarch', 128],
  ['cornflour', 128],
  ['polenta', 160],
  ['cornmeal', 160],
];

const LIQUID_HINTS = ['milk', 'buttermilk', 'cream', 'water', 'stock', 'broth', 'juice', 'oil', 'wine', 'syrup', 'salsa', 'sauce', 'yoghurt', 'yogurt', 'honey', 'vinegar'];

function gramsPerUsCup(name: string): number | null {
  const lower = name.toLowerCase();
  // Liquids such as buttermilk or cream stay as volumes.
  if (LIQUID_HINTS.some((hint) => new RegExp(`\\b${hint}\\b`).test(lower))) {
    return null;
  }
  for (const [phrase, grams] of GRAMS_PER_US_CUP) {
    if (lower.includes(phrase)) return grams;
  }
  return null;
}

/**
 * US ingredient names and the names Australians shop for. Longest phrases are
 * matched first, so "heavy whipping cream" is handled before "cream".
 * Zucchini and eggplant are left alone: Australians use the US words.
 */
const AUSTRALIAN_NAMES: Array<[string, string]> = [
  ['heavy whipping cream', 'thickened cream'],
  ['heavy cream', 'thickened cream'],
  ['whipping cream', 'thickened cream'],
  ['half-and-half', 'half milk, half pouring cream'],
  ['all-purpose flour', 'plain flour'],
  ['all purpose flour', 'plain flour'],
  ['self-rising flour', 'self-raising flour'],
  ['whole wheat flour', 'wholemeal flour'],
  ["confectioners' sugar", 'icing sugar'],
  ['confectioners sugar', 'icing sugar'],
  ['powdered sugar', 'icing sugar'],
  ['superfine sugar', 'caster sugar'],
  ['granulated sugar', 'white sugar'],
  ['light brown sugar', 'brown sugar'],
  ['semisweet chocolate chips', 'dark choc chips'],
  ['chocolate chips', 'choc chips'],
  ['baking soda', 'bicarbonate of soda'],
  ['cornstarch', 'cornflour'],
  ['kosher salt', 'sea salt flakes'],
  ['cilantro', 'coriander'],
  ['scallions', 'spring onions'],
  ['scallion', 'spring onion'],
  ['green onions', 'spring onions'],
  ['green onion', 'spring onion'],
  ['bell peppers', 'capsicums'],
  ['bell pepper', 'capsicum'],
  ['arugula', 'rocket'],
  ['romaine lettuce', 'cos lettuce'],
  ['ground beef', 'beef mince'],
  ['ground pork', 'pork mince'],
  ['ground chicken', 'chicken mince'],
  ['ground lamb', 'lamb mince'],
  ['ground turkey', 'turkey mince'],
  ['shrimp', 'prawns'],
  ['graham crackers', 'digestive biscuits'],
  ['monterey jack cheese', 'tasty cheese'],
  ['monterey jack', 'tasty cheese'],
];

/** Kitchen words in method steps. */
const AUSTRALIAN_KITCHEN_WORDS: Array<[string, string]> = [
  ['parchment paper', 'baking paper'],
  ['plastic wrap', 'cling wrap'],
  ['aluminum foil', 'foil'],
  ['cookie sheets', 'baking trays'],
  ['cookie sheet', 'baking tray'],
  ['sheet pans', 'baking trays'],
  ['sheet pan', 'baking tray'],
  ['nonstick skillet', 'non-stick frying pan'],
  ['skillets', 'frying pans'],
  ['skillet', 'frying pan'],
  ['broiler', 'grill'],
  ['broil', 'grill'],
];

const INGREDIENT_NOTES: Array<[string, string]> = [
  ['buttermilk', 'In the dairy aisle. No buttermilk? Stir 1 tbsp lemon juice into 250 ml milk and stand for 5 minutes.'],
  ['heavy cream', 'Thickened cream whips and holds up in sauces like US heavy cream.'],
  ['kosher salt', 'Use half the amount if you only have fine table salt.'],
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchCase(replacement: string, original: string): string {
  if (original.charAt(0) === original.charAt(0).toUpperCase() && original.charAt(0) !== original.charAt(0).toLowerCase()) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function applyDictionary(text: string, dictionary: Array<[string, string]>): { text: string; changed: boolean } {
  let result = text;
  let changed = false;
  // Replace with placeholders first so a replacement is never matched again
  // by a shorter phrase later in the list.
  const placeholders: string[] = [];
  for (const [from, to] of dictionary) {
    const pattern = new RegExp(`\\b${escapeRegExp(from)}\\b`, 'gi');
    result = result.replace(pattern, (match) => {
      changed = true;
      placeholders.push(matchCase(to, match));
      return `\u0000${placeholders.length - 1}\u0000`;
    });
  }
  result = result.replace(/\u0000(\d+)\u0000/g, (_match, index: string) => placeholders[Number(index)]);
  return { text: result, changed };
}

export function toAustralianName(name: string): { name: string; renamed: boolean } {
  const { text, changed } = applyDictionary(name, AUSTRALIAN_NAMES);
  return { name: text, renamed: changed };
}

function noteFor(originalName: string): string | undefined {
  const lower = originalName.toLowerCase();
  return INGREDIENT_NOTES.find(([phrase]) => lower.includes(phrase))?.[1];
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function trimNumber(value: number, decimals = 2): string {
  return Number.parseFloat(value.toFixed(decimals)).toString();
}

export function formatGrams(grams: number): { quantity: string; unit: string } {
  if (grams >= 1000) return { quantity: trimNumber(roundTo(grams, 50) / 1000), unit: 'kg' };
  if (grams >= 500) return { quantity: trimNumber(roundTo(grams, 10)), unit: 'g' };
  if (grams >= 20) return { quantity: trimNumber(roundTo(grams, 5)), unit: 'g' };
  return { quantity: trimNumber(Math.max(1, Math.round(grams))), unit: 'g' };
}

export function formatMillilitres(ml: number): { quantity: string; unit: string } {
  if (ml >= 1000) {
    const litres = trimNumber(roundTo(ml, 50) / 1000);
    return { quantity: litres, unit: litres === '1' ? 'litre' : 'litres' };
  }
  if (ml >= 500) return { quantity: trimNumber(roundTo(ml, 10)), unit: 'ml' };
  if (ml >= 20) return { quantity: trimNumber(roundTo(ml, 5)), unit: 'ml' };
  return { quantity: trimNumber(Math.max(1, Math.round(ml))), unit: 'ml' };
}

const KITCHEN_FRACTIONS = [0, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1];

/** Rounds to the nearest quarter or third, the marks on a measuring cup or spoon. */
export function roundToKitchenFraction(value: number): number {
  const whole = Math.floor(value);
  const remainder = value - whole;
  let best = KITCHEN_FRACTIONS[0];
  for (const fraction of KITCHEN_FRACTIONS) {
    if (Math.abs(fraction - remainder) < Math.abs(best - remainder)) best = fraction;
  }
  return whole + best;
}

function spoonsFromMillilitres(ml: number, tbspMl: number): { quantity: string; unit: string } {
  const teaspoons = ml / ML_PER_TSP;
  if (ml < tbspMl * 0.95) {
    const rounded = Math.max(0.25, roundToKitchenFraction(teaspoons));
    return { quantity: formatIngredientQuantity(rounded), unit: 'tsp' };
  }
  const tablespoons = Math.max(0.25, roundToKitchenFraction(ml / tbspMl));
  return { quantity: formatIngredientQuantity(tablespoons), unit: 'tbsp' };
}

interface ConvertedMeasure {
  quantity: string;
  unit: string;
  equivalent?: string;
}

function toAustralianMeasure(
  amount: number,
  unit: NormalisedUnit,
  source: MeasureSystem,
  name: string
): ConvertedMeasure | null {
  switch (unit.kind) {
    case 'mass':
      if (unit.label === 'g' || unit.label === 'kg') return null;
      return formatGrams(amount * (unit.factor ?? 1));
    case 'stick':
      return formatGrams(amount * GRAMS_PER_STICK_BUTTER);
    case 'volume': {
      if (unit.label === 'ml' || unit.label === 'l') return null;
      const ml = amount * (unit.factor ?? 1);
      const perCup = gramsPerUsCup(name);
      if (perCup) return formatGrams((ml / ML_PER_CUP.us) * perCup);
      return formatMillilitres(ml);
    }
    case 'cup': {
      if (source === 'metric') return null;
      const perCup = gramsPerUsCup(name);
      if (perCup) return formatGrams(amount * perCup);
      return formatMillilitres(amount * ML_PER_CUP.us);
    }
    case 'tbsp': {
      if (source === 'metric') return null;
      const ml = amount * ML_PER_TBSP.us;
      if (ml >= 60) {
        const perCup = gramsPerUsCup(name);
        if (perCup) return formatGrams((ml / ML_PER_CUP.us) * perCup);
        return formatMillilitres(ml);
      }
      const spoons = spoonsFromMillilitres(ml, ML_PER_TBSP.metric);
      return { ...spoons, equivalent: `${trimNumber(roundTo(ml, 5))} ml` };
    }
    default:
      return null;
  }
}

function formatOunces(grams: number): { quantity: string; unit: string } {
  const totalOunces = grams / GRAMS_PER_OZ;
  if (totalOunces >= 16) {
    const pounds = Math.floor(totalOunces / 16);
    const ounces = Math.round(totalOunces - pounds * 16);
    if (ounces === 0 || ounces === 16) {
      return { quantity: String(ounces === 16 ? pounds + 1 : pounds), unit: 'lb' };
    }
    return { quantity: `${pounds} lb ${ounces}`, unit: 'oz' };
  }
  return { quantity: formatIngredientQuantity(Math.max(0.25, Math.round(totalOunces * 4) / 4)), unit: 'oz' };
}

function usVolumeFromMillilitres(ml: number): { quantity: string; unit: string } {
  if (ml < ML_PER_CUP.us / 4 - 1) {
    const teaspoons = ml / ML_PER_TSP;
    if (teaspoons < 3 || (Number.isInteger(Math.round(teaspoons * 4) / 4) && teaspoons <= 5)) {
      return { quantity: formatIngredientQuantity(Math.max(0.25, roundToKitchenFraction(teaspoons))), unit: 'tsp' };
    }
    return { quantity: formatIngredientQuantity(Math.max(0.25, roundToKitchenFraction(ml / ML_PER_TBSP.us))), unit: 'tbsp' };
  }
  const cups = roundToKitchenFraction(ml / ML_PER_CUP.us);
  return { quantity: formatIngredientQuantity(cups), unit: cups > 1 ? 'cups' : 'cup' };
}

function toUsMeasure(
  amount: number,
  unit: NormalisedUnit,
  source: MeasureSystem
): { quantity: string; unit: string } | null {
  if (source === 'us') return null;
  switch (unit.kind) {
    case 'mass':
      if (unit.label !== 'g' && unit.label !== 'kg') return null;
      return formatOunces(amount * (unit.factor ?? 1));
    case 'volume':
      if (unit.label !== 'ml' && unit.label !== 'l') return null;
      return usVolumeFromMillilitres(amount * (unit.factor ?? 1));
    case 'cup':
      return usVolumeFromMillilitres(amount * ML_PER_CUP.metric);
    case 'tbsp':
      return usVolumeFromMillilitres(amount * ML_PER_TBSP.metric);
    default:
      return null;
  }
}

/**
 * Scales one ingredient and shows it in the chosen measures. With the
 * "australian" view, a US recipe's cups, spoons, sticks and pounds become
 * grams, millilitres and Australian spoons, and US names become local ones.
 */
export function convertIngredient(ingredient: IngredientInput, options: ConversionOptions): DisplayIngredient {
  const factor = options.factor && Number.isFinite(options.factor) && options.factor > 0 ? options.factor : 1;
  const unit = normaliseUnit(ingredient.unit);
  const parsed = parseIngredientQuantity(ingredient.quantity);
  const base: DisplayIngredient = {
    quantity: '',
    unit: unit.label,
    name: ingredient.name,
    converted: false,
    renamed: false,
    originalName: ingredient.name,
  };

  if (parsed === null) {
    base.quantity = typeof ingredient.quantity === 'number' ? String(ingredient.quantity) : ingredient.quantity;
  } else {
    const scaled = parsed * factor;
    base.quantity = formatIngredientQuantity(scaled);
    base.unit = pluralise(unit.label, scaled);

    const converted: ConvertedMeasure | null =
      options.view === 'australian'
        ? toAustralianMeasure(scaled, unit, options.source, ingredient.name)
        : options.view === 'us'
          ? toUsMeasure(scaled, unit, options.source)
          : null;

    if (converted) {
      base.quantity = converted.quantity;
      base.unit = converted.unit;
      base.converted = true;
      if (converted.equivalent) base.equivalent = converted.equivalent;
    }
  }

  if (options.view === 'australian' && options.source === 'us') {
    const renamed = toAustralianName(ingredient.name);
    base.name = renamed.name;
    base.renamed = renamed.renamed;
    const tip = noteFor(ingredient.name);
    if (tip) base.note = tip;
  }

  return base;
}

function fahrenheitToCelsius(fahrenheit: number): number {
  const celsius = ((fahrenheit - 32) * 5) / 9;
  return celsius >= 60 ? roundTo(celsius, 10) : Math.round(celsius);
}

function celsiusToFahrenheit(celsius: number): number {
  const fahrenheit = (celsius * 9) / 5 + 32;
  return fahrenheit >= 250 ? roundTo(fahrenheit, 25) : roundTo(fahrenheit, 5);
}

const FAHRENHEIT_PATTERN = /(\d{2,3})\s*(?:°\s*F\b|º\s*F\b|degrees\s+F(?:ahrenheit)?\b|F\b(?=[\s.,;)]|$))/g;
const CELSIUS_PATTERN = /(\d{2,3})\s*(?:°\s*C\b|º\s*C\b|degrees\s+C(?:elsius)?\b)/g;
const INCH_PAIR_PATTERN = /(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)[\s-]*(?:inch(?:es)?|in\.|")/gi;
const CUP_IN_STEP_PATTERN = /(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s+cups?\b/g;
const INCH_PATTERN = /(\d+(?:\.\d+)?)[\s-]*(?:inch(?:es)?\b|")/gi;

function inchesToCentimetres(inches: number): string {
  const cm = inches * 2.54;
  return trimNumber(cm >= 10 ? Math.round(cm) : Math.round(cm * 2) / 2);
}

/**
 * Rewrites a method step for the chosen view: oven temperatures, tin sizes
 * in inches, and (for Australian cooks) US ingredient and kitchen words.
 */
export function convertStepText(text: string, options: Pick<ConversionOptions, 'source' | 'view'>): string {
  if (options.view === 'australian' && options.source === 'us') {
    let result = text.replace(FAHRENHEIT_PATTERN, (_match, degrees: string) => {
      const fahrenheit = Number(degrees);
      const celsius = fahrenheitToCelsius(fahrenheit);
      const fan = fahrenheit >= 300 ? ` (${celsius - 20}°C fan-forced)` : '';
      return `${celsius}°C${fan}`;
    });
    result = result.replace(INCH_PAIR_PATTERN, (_match, a: string, b: string) =>
      `${inchesToCentimetres(Number(a))} x ${inchesToCentimetres(Number(b))} cm`
    );
    result = result.replace(INCH_PATTERN, (_match, inches: string) => `${inchesToCentimetres(Number(inches))} cm`);
    result = result.replace(CUP_IN_STEP_PATTERN, (_match, amount: string) => {
      const cups = parseIngredientQuantity(amount);
      if (cups === null) return _match;
      const { quantity, unit } = formatMillilitres(cups * ML_PER_CUP.us);
      return `${quantity} ${unit}`;
    });
    result = applyDictionary(result, AUSTRALIAN_NAMES).text;
    result = applyDictionary(result, AUSTRALIAN_KITCHEN_WORDS).text;
    return result;
  }

  if (options.view === 'us' && options.source === 'metric') {
    return text.replace(CELSIUS_PATTERN, (_match, degrees: string) => `${celsiusToFahrenheit(Number(degrees))}°F`);
  }

  return text;
}

const US_UNIT_KINDS = new Set(['stick']);
const US_UNIT_LABELS = new Set(['oz', 'lb', 'fl oz', 'pint', 'quart', 'gallon']);

/**
 * Guesses whether a recipe was written in US measures, so the create form can
 * suggest the right setting. The cook can always change it.
 */
export function detectMeasureSystem(ingredients: IngredientInput[], steps: string[]): MeasureSystem {
  let signals = 0;
  for (const ingredient of ingredients) {
    const unit = normaliseUnit(ingredient.unit);
    if (US_UNIT_KINDS.has(unit.kind) || US_UNIT_LABELS.has(unit.label)) signals += 2;
    if (toAustralianName(ingredient.name).renamed) signals += 1;
  }
  for (const step of steps) {
    FAHRENHEIT_PATTERN.lastIndex = 0;
    if (FAHRENHEIT_PATTERN.test(step)) signals += 2;
  }
  FAHRENHEIT_PATTERN.lastIndex = 0;
  return signals >= 2 ? 'us' : 'metric';
}

/** Which views make sense for a recipe, first entry is the default. */
export function availableViews(source: MeasureSystem): Array<{ view: MeasureView; label: string }> {
  return source === 'us'
    ? [
        { view: 'as-written', label: 'As written (US)' },
        { view: 'australian', label: 'Cook it the Aussie way' },
      ]
    : [
        { view: 'as-written', label: 'Australian' },
        { view: 'us', label: 'US cups and ounces' },
      ];
}
