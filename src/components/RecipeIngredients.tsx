'use client';

import { useState, useEffect } from 'react';
import { Users, Scale } from 'lucide-react';
import convert from 'convert-units';
import * as math from 'mathjs';

interface Ingredient {
  name: string;
  quantity: string;
  unit?: string;
}

interface RecipeIngredientsProps {
  initialIngredients: Ingredient[];
  baseServings: number;
  onServingsChange?: (newServings: number) => void;
}

export function RecipeIngredients({
  initialIngredients,
  baseServings,
  onServingsChange,
}: RecipeIngredientsProps) {
  const [servings, setServings] = useState(baseServings);
  const [system, setSystem] = useState<'metric' | 'imperial'>('metric');

  useEffect(() => {
    if (onServingsChange) {
      onServingsChange(servings);
    }
  }, [servings, onServingsChange]);

  const toggleSystem = () =>
    setSystem((prev) => (prev === 'metric' ? 'imperial' : 'metric'));

  const formatQuantity = (val: number): string => {
    // Try to format as fraction if it's close to common cooking fractions
    const tolerance = 0.05;
    const whole = Math.floor(val);
    const remainder = val - whole;

    if (remainder < tolerance) return whole.toString();
    if (Math.abs(remainder - 0.25) < tolerance)
      return whole > 0 ? `${whole} 1/4` : '1/4';
    if (Math.abs(remainder - 0.33) < tolerance)
      return whole > 0 ? `${whole} 1/3` : '1/3';
    if (Math.abs(remainder - 0.5) < tolerance)
      return whole > 0 ? `${whole} 1/2` : '1/2';
    if (Math.abs(remainder - 0.66) < tolerance)
      return whole > 0 ? `${whole} 2/3` : '2/3';
    if (Math.abs(remainder - 0.75) < tolerance)
      return whole > 0 ? `${whole} 3/4` : '3/4';

    // Fallback to decimal
    return parseFloat(val.toFixed(2)).toString();
  };

  const processIngredient = (ing: Ingredient) => {
    let scaledValue = 0;
    let value = 0;

    // Improved parsing for "1 1/2" or "1/2" or "1.5"
    try {
      if (ing.quantity.includes('/')) {
        // Handle fractions like "1 1/2" or "1/2"
        const parts = ing.quantity.split(' ');
        if (parts.length === 2) {
          value = parseFloat(parts[0]) + math.number(math.fraction(parts[1]));
        } else {
          value = math.number(math.fraction(ing.quantity));
        }
      } else {
        value = parseFloat(ing.quantity);
      }
    } catch (_e) {
      value = parseFloat(ing.quantity) || 0;
    }

    if (isNaN(value)) value = 0;
    scaledValue = value * (servings / baseServings);

    // Unit Conversion
    let displayValue = scaledValue;
    let displayUnit = ing.unit;

    if (ing.unit && scaledValue > 0) {
      try {
        const currentUnit = ing.unit.toLowerCase();
        let targetUnit = currentUnit;

        if (system === 'imperial') {
          if (currentUnit === 'g' || currentUnit === 'gram') targetUnit = 'oz';
          if (currentUnit === 'kg') targetUnit = 'lb';
          if (currentUnit === 'ml') targetUnit = 'fl-oz';
          if (currentUnit === 'l' || currentUnit === 'liter')
            targetUnit = 'gal';
        } else {
          if (currentUnit === 'oz' || currentUnit === 'ounce') targetUnit = 'g';
          if (currentUnit === 'lb' || currentUnit === 'pound')
            targetUnit = 'kg';
          if (currentUnit === 'fl-oz') targetUnit = 'ml';
          if (currentUnit === 'gal' || currentUnit === 'gallon')
            targetUnit = 'l';
        }

        if (targetUnit !== currentUnit) {
          // Map common cooking unit names to convert-units standard
          const unitMap: Record<string, string> = {
            'fl-oz': 'fl-oz',
            ounce: 'oz',
            pound: 'lb',
            gram: 'g',
            liter: 'l',
            gallon: 'gal',
          };
          const fromU = unitMap[currentUnit] || currentUnit;
          const toU = unitMap[targetUnit] || targetUnit;

          const result = convert(scaledValue)
            .from(
              fromU as unknown as Parameters<
                ReturnType<typeof convert>['from']
              >[0]
            )
            .to(
              toU as unknown as Parameters<ReturnType<typeof convert>['to']>[0]
            );
          displayValue = result;
          displayUnit = targetUnit;
        }
      } catch (_e) {
        // Conversion failed, keep original
      }
    }

    return {
      quantity: displayValue > 0 ? formatQuantity(displayValue) : ing.quantity,
      unit:
        displayUnit !== 'piece' && displayUnit !== 'universal'
          ? displayUnit
          : '',
    };
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between mb-4 gap-4">
        <h3 className="text-xl font-bold text-stone-800">Ingredients</h3>

        <div className="flex gap-3">
          {/* Unit Toggle */}
          <div className="w-28">
            {' '}
            {/* Fixed width container to prevent layout jump */}
            <button
              onClick={toggleSystem}
              className="w-full flex items-center justify-center gap-2 bg-stone-100 px-3 py-1.5 rounded-full text-stone-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors text-sm font-medium"
            >
              <Scale size={16} />
              {system === 'metric' ? 'Metric' : 'Imperial'}
            </button>
          </div>

          {/* Servings Scaler */}
          <div className="flex items-center gap-2 bg-stone-100 px-3 py-1.5 rounded-full">
            <Users size={16} className="text-stone-500" />
            <input
              type="number"
              min="1"
              className="w-12 bg-transparent text-center font-bold text-stone-700 focus:outline-none text-sm"
              value={servings}
              onChange={(e) =>
                setServings(Math.max(1, parseInt(e.target.value) || 1))
              }
            />
            <span className="text-sm text-stone-500">servings</span>
          </div>
        </div>
      </div>

      <ul className="space-y-3">
        {initialIngredients.map((ing, i) => {
          const { quantity, unit } = processIngredient(ing);
          return (
            <li
              key={i}
              className="flex items-start gap-3 p-3 bg-stone-50 rounded-lg text-stone-700"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0" />
              <span>
                <span className="font-bold text-stone-900 transition-all duration-300">
                  {quantity}
                </span>
                {unit && (
                  <span className="text-stone-500 font-medium ml-1">
                    {unit}
                  </span>
                )}
                <span className="ml-1">{ing.name}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
