const UNICODE_FRACTIONS: Record<string, string> = {
  '¼': ' 1/4',
  '½': ' 1/2',
  '¾': ' 3/4',
  '⅓': ' 1/3',
  '⅔': ' 2/3',
  '⅛': ' 1/8',
};

function parseFraction(text: string): number | null {
  const match = /^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(text);
  if (!match) return null;
  const denominator = Number(match[2]);
  if (denominator === 0) return null;
  return Number(match[1]) / denominator;
}

/**
 * Reads amounts such as "2", "1.5", "1/2", "1 1/2" or "1½". Returns null for
 * text like "to taste". A range such as "2-3" reads as its first number.
 * Written by hand rather than with mathjs, which added a large library to
 * every recipe page for this one job.
 */
export function parseIngredientQuantity(rawQuantity: string | number) {
  if (typeof rawQuantity === 'number') {
    return Number.isFinite(rawQuantity) ? rawQuantity : null;
  }

  let quantity = rawQuantity.trim();
  for (const [symbol, replacement] of Object.entries(UNICODE_FRACTIONS)) {
    quantity = quantity.split(symbol).join(replacement);
  }
  quantity = quantity.trim();
  if (!quantity) {
    return null;
  }

  if (quantity.includes('/')) {
    const parts = quantity.split(/\s+/).filter(Boolean);
    if (parts.length === 2) {
      const whole = Number.parseFloat(parts[0]);
      const fraction = parseFraction(parts[1]);
      if (Number.isFinite(whole) && fraction !== null) {
        return whole + fraction;
      }
    } else if (parts.length === 1) {
      const fraction = parseFraction(parts[0]);
      if (fraction !== null) {
        return fraction;
      }
    }
    // A slash we could not read (such as "1/0") is not a number.
    return null;
  }

  const parsed = Number.parseFloat(quantity);
  return Number.isFinite(parsed) ? parsed : null;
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
