'use client'

import { useState } from 'react'
import { Users, Scale } from 'lucide-react'
import convert from 'convert-units'

interface Ingredient {
  name: string
  quantity: string
  unit?: string // Now optional as legacy data might not have it
}

interface RecipeIngredientsProps {
  initialIngredients: Ingredient[]
  baseServings: number
}

export function RecipeIngredients({ initialIngredients, baseServings }: RecipeIngredientsProps) {
  const [servings, setServings] = useState(baseServings)
  const [system, setSystem] = useState<'metric' | 'imperial'>('metric')

  const toggleSystem = () => setSystem(prev => prev === 'metric' ? 'imperial' : 'metric')

  const processIngredient = (ing: Ingredient) => {
    // 1. Scale Quantity
    const match = ing.quantity.match(/^(\d+(?:\.\d+)?|\d+\/\d+)(.*)$/)
    
    let scaledValue = 0
    let textPart = ''

    if (match) {
      const numberPart = match[1]
      textPart = match[2]

      let value = 0
      if (numberPart.includes('/')) {
        const [num, den] = numberPart.split('/').map(Number)
        value = num / den
      } else {
        value = parseFloat(numberPart)
      }

      scaledValue = (value * (servings / baseServings))
    }

    // 2. Convert Unit (if applicable)
    let displayValue = scaledValue
    let displayUnit = ing.unit

    if (ing.unit && scaledValue > 0) {
      try {
        // Check if unit is convertible
        // convert-units throws if unit is unknown
        const currentUnit = ing.unit as any
        
        // Define target unit based on system and type
        // This is a simplified heuristic. Ideally, we map specific units to their counterparts.
        // e.g. g -> oz, kg -> lb, ml -> fl-oz, l -> gal
        let targetUnit = currentUnit

        if (system === 'imperial') {
           if (currentUnit === 'g') targetUnit = 'oz'
           if (currentUnit === 'kg') targetUnit = 'lb'
           if (currentUnit === 'ml') targetUnit = 'fl-oz'
           if (currentUnit === 'l') targetUnit = 'gal'
        } else {
           if (currentUnit === 'oz') targetUnit = 'g'
           if (currentUnit === 'lb') targetUnit = 'kg'
           if (currentUnit === 'fl-oz') targetUnit = 'ml'
           if (currentUnit === 'gal') targetUnit = 'l'
        }

        if (targetUnit !== currentUnit) {
          const result = convert(scaledValue).from(currentUnit).to(targetUnit)
          displayValue = result
          displayUnit = targetUnit
        }
      } catch (e) {
        // Unit not supported by library or custom unit (e.g. 'piece'), ignore conversion
      }
    }

    // Format
    const formattedValue = displayValue > 0 
      ? parseFloat(displayValue.toFixed(2)).toString() 
      : ing.quantity // Fallback if no number found originally

    return { 
      quantity: formattedValue, 
      unit: displayUnit !== 'piece' && displayUnit !== 'universal' ? displayUnit : '', 
      originalText: textPart 
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between mb-4 gap-4">
        <h3 className="text-xl font-bold text-stone-800">Ingredients</h3>
        
        <div className="flex gap-3">
          {/* Unit Toggle */}
          <button
            onClick={toggleSystem}
            className="flex items-center gap-2 bg-stone-100 px-3 py-1.5 rounded-full text-stone-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors text-sm font-medium"
          >
            <Scale size={16} />
            {system === 'metric' ? 'Metric' : 'Imperial'}
          </button>

          {/* Servings Scaler */}
          <div className="flex items-center gap-2 bg-stone-100 px-3 py-1.5 rounded-full">
            <Users size={16} className="text-stone-500" />
            <input
              type="number"
              min="1"
              className="w-12 bg-transparent text-center font-bold text-stone-700 focus:outline-none text-sm"
              value={servings}
              onChange={(e) => setServings(Math.max(1, parseInt(e.target.value) || 1))}
            />
            <span className="text-sm text-stone-500">servings</span>
          </div>
        </div>
      </div>

      <ul className="space-y-3">
        {initialIngredients.map((ing, i) => {
          const { quantity, unit, originalText } = processIngredient(ing)
          return (
            <li key={i} className="flex items-start gap-3 p-3 bg-stone-50 rounded-lg text-stone-700">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0" />
              <span>
                <span className="font-bold text-stone-900 transition-all duration-300">
                  {quantity}
                </span>
                {unit && <span className="text-stone-500 font-medium ml-1">{unit}</span>}
                <span className="ml-1">{ing.name}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}