import * as math from 'mathjs';

export function parseIngredientQuantity(rawQuantity: string | number) {
  if (typeof rawQuantity === 'number') {
    return Number.isFinite(rawQuantity) ? rawQuantity : null;
  }

  const quantity = rawQuantity.trim();
  if (!quantity) {
    return null;
  }

  try {
    if (quantity.includes('/')) {
      const parts = quantity.split(' ').filter(Boolean);

      if (parts.length === 2) {
        const whole = Number.parseFloat(parts[0]);
        const fraction = math.number(math.fraction(parts[1]));

        if (Number.isFinite(whole) && Number.isFinite(fraction)) {
          return whole + fraction;
        }
      } else {
        const fraction = math.number(math.fraction(quantity));
        if (Number.isFinite(fraction)) {
          return fraction;
        }
      }
    }

    const parsed = Number.parseFloat(quantity);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function formatIngredientQuantity(value: number) {
  const tolerance = 0.05;
  const whole = Math.floor(value);
  const remainder = value - whole;

  if (Math.abs(remainder) < tolerance) {
    return whole.toString();
  }

  if (Math.abs(remainder - 0.25) < tolerance) {
    return whole > 0 ? `${whole} 1/4` : '1/4';
  }
  if (Math.abs(remainder - 0.33) < tolerance) {
    return whole > 0 ? `${whole} 1/3` : '1/3';
  }
  if (Math.abs(remainder - 0.5) < tolerance) {
    return whole > 0 ? `${whole} 1/2` : '1/2';
  }
  if (Math.abs(remainder - 0.66) < tolerance) {
    return whole > 0 ? `${whole} 2/3` : '2/3';
  }
  if (Math.abs(remainder - 0.75) < tolerance) {
    return whole > 0 ? `${whole} 3/4` : '3/4';
  }

  return Number.parseFloat(value.toFixed(2)).toString();
}

export function scaleIngredientQuantity(
  rawQuantity: string | number,
  baseServings: number,
  servings: number
) {
  if (!Number.isFinite(baseServings) || baseServings <= 0) {
    return null;
  }

  const quantity = parseIngredientQuantity(rawQuantity);
  if (quantity === null) {
    return null;
  }

  const scaledValue = quantity * (servings / baseServings);
  return formatIngredientQuantity(scaledValue);
}
