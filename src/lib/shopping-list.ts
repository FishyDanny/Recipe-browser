import {
  convertIngredient,
  formatGrams,
  formatMillilitres,
  normaliseUnit,
  pluralise,
  type MeasureSystem,
} from '@/lib/measures';
import { formatIngredientQuantity, parseIngredientQuantity } from '@/lib/ingredientScaling';
import type { SafeRecipeIngredient } from '@/lib/recipeDataSafety';

/**
 * Turns a week of planned recipes into one shopping list.
 *
 * US recipes are first put into Australian measures (the same conversion the
 * recipe page uses), so "1 cup flour" from a US blog becomes grams before it
 * meets an Australian recipe's flour. Amounts are then added together only
 * when the name, the unit and the measuring system all match: 2 Australian
 * cups and 1 US cup of stock are never added up as "3 cups". Grams and
 * kilograms, and millilitres and litres, count as one unit each.
 */

export const AISLES = [
  'Fruit and veg',
  'Meat and seafood',
  'Dairy and eggs',
  'Bakery',
  'Pantry',
  'Herbs and spices',
  'Frozen',
  'Other',
] as const;

export type Aisle = (typeof AISLES)[number];

export function isAisle(value: string | null | undefined): value is Aisle {
  return AISLES.includes(value as Aisle);
}

function wordPattern(words: string[]): RegExp {
  const escaped = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'));
  return new RegExp(`\\b(?:${escaped.join('|')})(?:s|es)?\\b`, 'i');
}

/** Checked in order; the first match wins, so specific phrases come before general words. */
const AISLE_RULES: Array<[Aisle, RegExp]> = [
  ['Frozen', wordPattern(['frozen', 'ice cream'])],
  [
    'Pantry',
    wordPattern([
      'tinned', 'canned', 'tin of', 'can of', 'stock', 'broth', 'passata', 'tomato paste', 'coconut milk', 'coconut cream',
      'peanut butter', 'soy sauce', 'fish sauce', 'oyster sauce', 'worcestershire sauce', 'hoisin sauce', 'sauce', 'vinegar',
      'oil', 'flour', 'cornflour', 'sugar', 'golden syrup', 'maple syrup', 'honey', 'rice', 'pasta', 'spaghetti', 'penne',
      'noodle', 'oat', 'lentil', 'chickpea', 'kidney bean', 'black bean', 'cannellini bean', 'baked bean', 'baking powder',
      'bicarbonate of soda', 'bicarb soda', 'baking soda', 'cocoa', 'chocolate', 'vanilla', 'yeast', 'breadcrumb',
      'curry paste', 'mustard', 'jam', 'almond', 'cashew', 'peanut', 'walnut', 'pecan', 'pine nut', 'sesame seed',
      'sultana', 'raisin', 'desiccated coconut', 'couscous', 'quinoa', 'polenta', 'custard powder', 'gelatine',
    ]),
  ],
  [
    'Herbs and spices',
    wordPattern([
      'salt', 'pepper', 'peppercorn', 'cumin', 'paprika', 'turmeric', 'cinnamon', 'nutmeg', 'chilli flake', 'chilli powder',
      'garlic powder', 'onion powder', 'curry powder', 'garam masala', 'cardamom', 'ground ginger', 'ground coriander',
      'mixed spice', 'allspice', 'bay leaf', 'bay leaves', 'dried oregano', 'dried thyme', 'dried rosemary', 'dried basil',
      'dried parsley', 'dried mint', 'dried chilli', 'star anise', 'fennel seed', 'mustard seed', 'ground cloves',
      'whole cloves',
    ]),
  ],
  [
    'Meat and seafood',
    wordPattern([
      'chicken', 'beef', 'lamb', 'pork', 'bacon', 'ham', 'mince', 'sausage', 'chorizo', 'prosciutto', 'salami', 'turkey',
      'steak', 'shank', 'fillet', 'prawn', 'fish', 'salmon', 'tuna', 'barramundi', 'snapper', 'squid', 'mussel', 'veal',
    ]),
  ],
  [
    'Dairy and eggs',
    wordPattern([
      'milk', 'buttermilk', 'cream', 'sour cream', 'thickened cream', 'butter', 'cheese', 'cheddar', 'parmesan', 'feta',
      'mozzarella', 'ricotta', 'mascarpone', 'haloumi', 'yoghurt', 'yogurt', 'egg', 'creme fraiche',
    ]),
  ],
  ['Bakery', wordPattern(['bread', 'roll', 'tortilla', 'wrap', 'pita', 'bun', 'sourdough', 'baguette', 'brioche', 'naan'])],
  [
    'Fruit and veg',
    wordPattern([
      'onion', 'spring onion', 'shallot', 'garlic', 'ginger', 'tomato', 'potato', 'sweet potato', 'carrot', 'celery',
      'capsicum', 'lemon', 'lime', 'orange', 'apple', 'pear', 'banana', 'berry', 'berries', 'strawberry', 'blueberry',
      'raspberry', 'spinach', 'lettuce', 'rocket', 'cucumber', 'zucchini', 'pumpkin', 'mushroom', 'broccoli', 'broccolini',
      'cauliflower', 'cabbage', 'kale', 'eggplant', 'leek', 'corn', 'green bean', 'snow pea', 'pea', 'avocado', 'chilli',
      'coriander', 'parsley', 'basil', 'mint', 'rosemary', 'thyme', 'dill', 'chives', 'lemongrass', 'beetroot', 'asparagus',
      'bok choy', 'fennel', 'mango', 'pineapple', 'passionfruit', 'rhubarb', 'herb',
    ]),
  ],
];

/** A best guess at the supermarket aisle for an ingredient, from its name. */
export function aisleFor(name: string): Aisle {
  const lower = name.toLowerCase();
  for (const [aisle, pattern] of AISLE_RULES) {
    if (pattern.test(lower)) return aisle;
  }
  return 'Other';
}

export interface PlannedRecipe {
  recipeId: string;
  measureSystem: MeasureSystem;
  ingredients: SafeRecipeIngredient[];
}

export interface MergedShoppingItem {
  ingredientName: string;
  /** Amount and unit to buy, e.g. "375 g" or "2 + a pinch", or null when the recipes give none. */
  quantity: string | null;
  aisle: Aisle;
  /** Name, unit and measuring system: the rule for what can be added together. */
  mergeKey: string;
  sourceRecipeIds: string[];
}

type UnitFamily = 'g' | 'ml' | string;

interface Accumulator {
  name: string;
  family: UnitFamily;
  /** For g and ml, the total in grams or millilitres; otherwise in the unit itself. */
  total: number;
  hasAmount: boolean;
  unitLabel: string;
  notes: string[];
  mergeKey: string;
  recipeIds: Set<string>;
  order: number;
}

function normaliseName(name: string): string {
  return name.toLowerCase().replace(/\s+/g, ' ').trim();
}

function formatTotal(entry: Accumulator): string | null {
  const parts: string[] = [];
  if (entry.hasAmount) {
    if (entry.family === 'g') {
      const grams = formatGrams(entry.total);
      parts.push(`${grams.quantity} ${grams.unit}`);
    } else if (entry.family === 'ml') {
      const ml = formatMillilitres(entry.total);
      parts.push(`${ml.quantity} ${ml.unit}`);
    } else {
      const amount = formatIngredientQuantity(entry.total);
      const unit = pluralise(entry.unitLabel, entry.total);
      parts.push(unit ? `${amount} ${unit}` : amount);
    }
  }
  parts.push(...entry.notes);
  return parts.length > 0 ? parts.join(' + ') : null;
}

/** Merges the ingredients of every planned recipe into one list, grouped by aisle. */
export function buildShoppingList(recipes: PlannedRecipe[]): MergedShoppingItem[] {
  const merged = new Map<string, Accumulator>();
  let order = 0;

  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients) {
      const shown =
        recipe.measureSystem === 'us'
          ? convertIngredient(ingredient, { source: 'us', view: 'australian' })
          : convertIngredient(ingredient, { source: 'metric', view: 'as-written' });
      const name = shown.name.trim();
      if (!name) continue;

      const unit = normaliseUnit(shown.unit);
      const amount = shown.quantity ? parseIngredientQuantity(shown.quantity) : null;

      let family: UnitFamily;
      let base = amount;
      if (unit.kind === 'mass' && (unit.label === 'g' || unit.label === 'kg')) {
        family = 'g';
        base = amount === null ? null : amount * (unit.factor ?? 1);
      } else if (unit.kind === 'volume' && (unit.label === 'ml' || unit.label === 'l')) {
        family = 'ml';
        base = amount === null ? null : amount * (unit.factor ?? 1);
      } else {
        family = unit.label.toLowerCase();
      }

      // Cups and spoons mean different amounts in each country, so a US
      // measure that was not converted stays apart from an Australian one.
      const systemSensitive = unit.kind === 'cup' || unit.kind === 'tbsp' || unit.kind === 'stick';
      const system: MeasureSystem = recipe.measureSystem === 'us' && !shown.converted && systemSensitive ? 'us' : 'metric';
      const mergeKey = `${normaliseName(name)}|${family}|${system}`;

      const existing = merged.get(mergeKey);
      const entry: Accumulator = existing ?? {
        name,
        family,
        total: 0,
        hasAmount: false,
        unitLabel: unit.label,
        notes: [],
        mergeKey,
        recipeIds: new Set<string>(),
        order: order++,
      };
      if (base !== null) {
        entry.total += base;
        entry.hasAmount = true;
      } else if (shown.quantity && !entry.notes.includes(shown.quantity)) {
        entry.notes.push(shown.quantity);
      }
      entry.recipeIds.add(recipe.recipeId);
      merged.set(mergeKey, entry);
    }
  }

  return Array.from(merged.values())
    .map((entry) => ({ entry, aisle: aisleFor(entry.name) }))
    .sort((a, b) => AISLES.indexOf(a.aisle) - AISLES.indexOf(b.aisle) || a.entry.order - b.entry.order)
    .map(({ entry, aisle }) => ({
      ingredientName: entry.name,
      quantity: formatTotal(entry),
      aisle,
      mergeKey: entry.mergeKey,
      sourceRecipeIds: Array.from(entry.recipeIds),
    }));
}

export interface ShoppingListEntry {
  id: string;
  ingredientName: string;
  quantity: string | null;
  isChecked: boolean;
  aisle: string | null;
}

/** Groups list items by aisle in store order; items without an aisle are guessed from their name. */
export function groupByAisle<T extends ShoppingListEntry>(items: T[]): Array<{ aisle: Aisle; items: T[] }> {
  const groups = new Map<Aisle, T[]>();
  for (const item of items) {
    const aisle = isAisle(item.aisle) ? item.aisle : aisleFor(item.ingredientName);
    groups.set(aisle, [...(groups.get(aisle) ?? []), item]);
  }
  return AISLES.filter((aisle) => groups.has(aisle)).map((aisle) => ({ aisle, items: groups.get(aisle) ?? [] }));
}
