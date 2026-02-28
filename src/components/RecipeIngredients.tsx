'use client';

import { useState } from 'react';
import { Users, Scale } from 'lucide-react';
import convert from 'convert-units';
import {
  formatIngredientQuantity,
  parseIngredientQuantity,
} from '@/lib/ingredientScaling';

interface Ingredient {
  name: string;
  quantity: string | number;
  unit?: string;
}

interface RecipeIngredientsProps {
  initialIngredients: Ingredient[];
  baseServings: number;
  servings?: number;
  onServingsChange?: (newServings: number) => void;
}

export function RecipeIngredients({
  initialIngredients,
  baseServings,
  servings,
  onServingsChange,
}: RecipeIngredientsProps) {
  const [internalServings, setInternalServings] = useState(baseServings);
  const [system, setSystem] = useState<'metric' | 'imperial'>('metric');
  const currentServings = servings ?? internalServings;

  const toggleSystem = () =>
    setSystem((prev) => (prev === 'metric' ? 'imperial' : 'metric'));

  const updateServings = (nextServings: number) => {
    if (servings === undefined) {
      setInternalServings(nextServings);
    }

    onServingsChange?.(nextServings);
  };

  const processIngredient = (ing: Ingredient) => {
    const parsedValue = parseIngredientQuantity(ing.quantity);
    if (parsedValue === null) {
      return {
        quantity:
          typeof ing.quantity === 'number'
            ? ing.quantity.toString()
            : ing.quantity,
        unit:
          ing.unit !== 'piece' && ing.unit !== 'universal' ? ing.unit || '' : '',
      };
    }

    const scaledValue = parsedValue * (currentServings / baseServings);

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
      } catch {
        // Conversion failed, keep original
      }
    }

    return {
      quantity: formatIngredientQuantity(displayValue),
      unit:
        displayUnit !== 'piece' && displayUnit !== 'universal'
          ? displayUnit || ''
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
              value={currentServings}
              onChange={(e) =>
                updateServings(Math.max(1, Number.parseInt(e.target.value, 10) || 1))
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
