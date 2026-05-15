'use client';

import { Flame } from 'lucide-react';

interface NutritionData {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
}

interface NutritionBreakdownProps {
  nutrition: NutritionData | null;
  servings: number;
  currentServings: number;
  isPro: boolean;
}

function scaleValue(value: number, baseServings: number, currentServings: number): number {
  const scale = currentServings / baseServings;
  return Math.round(value * scale);
}

export function NutritionBreakdown({ nutrition, servings, currentServings, isPro }: NutritionBreakdownProps) {
  if (!isPro) {
    return (
      <div className="bg-stone-50 rounded-2xl border border-stone-200 p-6 text-center">
        <Flame size={28} className="text-stone-400 mx-auto mb-2" />
        <h3 className="font-bold text-stone-800 text-sm mb-1">Nutrition Breakdown</h3>
        <p className="text-stone-500 text-xs mb-3">
          See calories, protein, carbs, and fat per serving.
        </p>
        <a
          href="/pro"
          className="inline-block bg-emerald-600 text-white px-4 py-1.5 rounded-full font-bold text-xs hover:bg-emerald-700 transition-colors"
        >
          Upgrade to Pro
        </a>
      </div>
    );
  }

  if (!nutrition) {
    return (
      <div className="bg-stone-50 rounded-2xl border border-stone-200 p-6 text-center">
        <Flame size={28} className="text-stone-400 mx-auto mb-2" />
        <p className="text-stone-500 text-sm">Nutrition data not available for this recipe.</p>
      </div>
    );
  }

  const scaled = {
    calories: scaleValue(nutrition.calories, servings, currentServings),
    protein: scaleValue(nutrition.protein, servings, currentServings),
    carbs: scaleValue(nutrition.carbs, servings, currentServings),
    fat: scaleValue(nutrition.fat, servings, currentServings),
    fibre: scaleValue(nutrition.fibre, servings, currentServings),
  };

  const macros = [
    { label: 'Calories', value: scaled.calories, unit: 'kcal', color: 'bg-orange-100 text-orange-700' },
    { label: 'Protein', value: scaled.protein, unit: 'g', color: 'bg-red-100 text-red-700' },
    { label: 'Carbs', value: scaled.carbs, unit: 'g', color: 'bg-amber-100 text-amber-700' },
    { label: 'Fat', value: scaled.fat, unit: 'g', color: 'bg-yellow-100 text-yellow-700' },
    { label: 'Fibre', value: scaled.fibre, unit: 'g', color: 'bg-green-100 text-green-700' },
  ];

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-5">
      <div className="flex items-center gap-2 mb-4">
        <Flame size={20} className="text-emerald-600" />
        <h3 className="font-bold text-stone-800 text-sm">Nutrition per serving</h3>
        <span className="text-xs text-stone-400 ml-auto">{currentServings} servings</span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {macros.map((macro) => (
          <div key={macro.label} className={`${macro.color} rounded-xl p-3 text-center`}>
            <div className="text-xl font-black">{macro.value}</div>
            <div className="text-xs font-medium opacity-70">{macro.unit}</div>
            <div className="text-[10px] mt-1 opacity-60">{macro.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}