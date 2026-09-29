/** Units offered in the recipe form. Values are what gets stored with each ingredient. */
export interface UnitOption {
  value: string;
  label: string;
}

export interface UnitGroup {
  label: string;
  units: UnitOption[];
}

export const UNIT_GROUPS: UnitGroup[] = [
  {
    label: 'Spoons and cups',
    units: [
      { value: 'tsp', label: 'tsp' },
      { value: 'tbsp', label: 'tbsp' },
      { value: 'cup', label: 'cup' },
    ],
  },
  {
    label: 'Weight',
    units: [
      { value: 'g', label: 'g' },
      { value: 'kg', label: 'kg' },
      { value: 'oz', label: 'oz' },
      { value: 'lb', label: 'lb' },
    ],
  },
  {
    label: 'Liquid',
    units: [
      { value: 'ml', label: 'ml' },
      { value: 'l', label: 'litres' },
      { value: 'fl oz', label: 'fl oz' },
      { value: 'pint', label: 'US pint' },
      { value: 'quart', label: 'US quart' },
    ],
  },
  {
    label: 'Other',
    units: [
      { value: 'stick', label: 'stick (butter)' },
      { value: 'clove', label: 'clove' },
      { value: 'pinch', label: 'pinch' },
      { value: 'bunch', label: 'bunch' },
      { value: 'can', label: 'can' },
      { value: 'slice', label: 'slice' },
      { value: 'sprig', label: 'sprig' },
    ],
  },
];

const KNOWN_VALUES = new Set(UNIT_GROUPS.flatMap((group) => group.units.map((unit) => unit.value)));

/**
 * Maps a stored unit to a value the form's select understands. Older recipes
 * used convert-units names such as "Tbs", "fl-oz" or "piece".
 */
export function toFormUnit(unit: string | undefined): string {
  const raw = (unit ?? '').trim();
  const lower = raw.toLowerCase();
  const aliases: Record<string, string> = {
    tbs: 'tbsp',
    tablespoon: 'tbsp',
    teaspoon: 'tsp',
    'fl-oz': 'fl oz',
    pnt: 'pint',
    qt: 'quart',
    piece: '',
    whole: '',
    universal: '',
    cups: 'cup',
    litre: 'l',
    liter: 'l',
    gram: 'g',
    grams: 'g',
  };
  if (lower in aliases) return aliases[lower];
  if (KNOWN_VALUES.has(lower)) return lower;
  return raw;
}
