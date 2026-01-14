export const UNITS = [
  // Metric
  { label: 'Grams (g)', value: 'g', system: 'metric' },
  { label: 'Kilograms (kg)', value: 'kg', system: 'metric' },
  { label: 'Milliliters (ml)', value: 'ml', system: 'metric' },
  { label: 'Liters (l)', value: 'l', system: 'metric' },
  
  // Imperial
  { label: 'Ounces (oz)', value: 'oz', system: 'imperial' },
  { label: 'Pounds (lb)', value: 'lb', system: 'imperial' },
  { label: 'Teaspoons (tsp)', value: 'tsp', system: 'imperial' },
  { label: 'Tablespoons (tbsp)', value: 'Tbs', system: 'imperial' }, // convert-units uses 'Tbs'
  { label: 'Cups (cup)', value: 'cup', system: 'imperial' },
  { label: 'Pints (pnt)', value: 'pnt', system: 'imperial' },
  { label: 'Quarts (qt)', value: 'qt', system: 'imperial' },
  { label: 'Gallons (gal)', value: 'gal', system: 'imperial' },

  // Standard / Universal
  { label: 'Piece', value: 'piece', system: 'universal' },
  { label: 'Pinch', value: 'pinch', system: 'universal' },
  { label: 'Bunch', value: 'bunch', system: 'universal' },
  { label: 'Clove', value: 'clove', system: 'universal' },
  { label: 'Slice', value: 'slice', system: 'universal' },
  { label: 'Can', value: 'can', system: 'universal' },
]

export const METRIC_UNITS = UNITS.filter(u => u.system === 'metric' || u.system === 'universal')
export const IMPERIAL_UNITS = UNITS.filter(u => u.system === 'imperial' || u.system === 'universal')
