'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { X, CheckCircle, Circle, Maximize2, Minus, Plus } from 'lucide-react';
import { scaleIngredientQuantity } from '@/lib/ingredientScaling';

interface CookModeInstruction {
  text: string;
  image?: string;
}

interface CookModeIngredient {
  name: string;
  quantity: string | number;
  unit?: string;
}

interface CookModeRecipe {
  title: string;
  ingredients: CookModeIngredient[];
  instructions: Array<string | CookModeInstruction>;
  baseServings?: number;
}

interface CookModeProps {
  recipe: CookModeRecipe;
  className?: string;
}

interface CookProgress {
  ingredients: number[];
  steps: number[];
  servings?: number;
}

function getInstructionText(
  instruction: string | CookModeInstruction
): CookModeInstruction {
  return typeof instruction === 'string'
    ? { text: instruction }
    : instruction;
}

function CookModeModal({
  recipe,
  onClose,
}: {
  recipe: CookModeRecipe;
  onClose: () => void;
}) {
  const baseServings = recipe.baseServings && recipe.baseServings > 0 ? recipe.baseServings : 4;
  const [servings, setServings] = useState(baseServings);
  const [keepScreenOn, setKeepScreenOn] = useState(true);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  // State for tracking progress
  const [checkedIngredients, setCheckedIngredients] = useState<Set<number>>(
    new Set()
  );
  const [checkedSteps, setCheckedSteps] = useState<Set<number>>(new Set());

  const releaseWakeLock = useCallback(async () => {
    if (!wakeLockRef.current) {
      return;
    }

    try {
      await wakeLockRef.current.release();
    } finally {
      wakeLockRef.current = null;
      setWakeLockActive(false);
    }
  }, []);

  const requestWakeLock = useCallback(async () => {
    if (!('wakeLock' in navigator) || wakeLockRef.current) {
      return;
    }

    try {
      const lock = await navigator.wakeLock.request('screen');
      wakeLockRef.current = lock;
      setWakeLockActive(true);

      if (typeof lock.addEventListener === 'function') {
        lock.addEventListener('release', () => {
          wakeLockRef.current = null;
          setWakeLockActive(false);
        });
      }
    } catch (error) {
      console.error('Wake Lock failed:', error);
      setWakeLockActive(false);
    }
  }, []);

  useEffect(() => {
    if (!keepScreenOn) {
      void releaseWakeLock();
      return;
    }

    void requestWakeLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && keepScreenOn) {
        void requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void releaseWakeLock();
    };
  }, [keepScreenOn, releaseWakeLock, requestWakeLock]);

  // Persistence (Local Storage) - Load on mount
  useEffect(() => {
    const saved = localStorage.getItem(`cook-progress-${recipe.title}`);
    if (!saved) {
      return;
    }

    try {
      const parsed = JSON.parse(saved) as CookProgress;
      if (Array.isArray(parsed.ingredients)) {
        setCheckedIngredients(new Set(parsed.ingredients));
      }
      if (Array.isArray(parsed.steps)) {
        setCheckedSteps(new Set(parsed.steps));
      }
      if (
        typeof parsed.servings === 'number' &&
        Number.isFinite(parsed.servings) &&
        parsed.servings >= 1
      ) {
        setServings(Math.floor(parsed.servings));
      }
    } catch {
      // Ignore malformed local progress.
    }
  }, [recipe.title]);

  useEffect(() => {
    const payload: CookProgress = {
      ingredients: Array.from(checkedIngredients),
      steps: Array.from(checkedSteps),
      servings,
    };

    localStorage.setItem(`cook-progress-${recipe.title}`, JSON.stringify(payload));
  }, [checkedIngredients, checkedSteps, servings, recipe.title]);

  const toggleIngredient = (index: number) => {
    const next = new Set(checkedIngredients);
    if (next.has(index)) {
      next.delete(index);
    } else {
      next.add(index);
    }
    setCheckedIngredients(next);
  };

  const toggleStep = (index: number) => {
    const next = new Set(checkedSteps);
    if (next.has(index)) {
      next.delete(index);
    } else {
      next.add(index);
    }
    setCheckedSteps(next);
  };

  const updateServings = (value: number) => {
    const nextServings = Math.max(1, Math.floor(value));
    setServings(nextServings);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-white overflow-y-auto animate-in slide-in-from-bottom-10 duration-300">
      <div className="sticky top-0 bg-white/90 backdrop-blur-md border-b border-stone-100 p-4 flex justify-between items-center z-10">
        <h2 className="text-xl font-bold text-stone-800 truncate pr-4">
          {recipe.title}
        </h2>
        <button
          onClick={onClose}
          className="p-2 bg-stone-100 rounded-full hover:bg-stone-200 transition-colors"
          aria-label="Exit cook mode"
        >
          <X size={24} className="text-stone-600" />
        </button>
      </div>

      <div className="container mx-auto px-6 py-8 max-w-3xl space-y-8">
        <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between p-4 rounded-2xl border border-stone-200 bg-stone-50">
          <label className="inline-flex items-center gap-3 text-stone-700 font-medium">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
              checked={keepScreenOn}
              onChange={(event) => setKeepScreenOn(event.target.checked)}
            />
            Keep Screen On
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="p-2 rounded-full bg-white border border-stone-200 text-stone-700 hover:bg-stone-100 transition-colors"
              onClick={() => updateServings(servings - 1)}
              aria-label="Decrease servings"
            >
              <Minus size={16} />
            </button>
            <label htmlFor="cook-mode-servings" className="sr-only">
              Servings
            </label>
            <input
              id="cook-mode-servings"
              type="number"
              min={1}
              className="w-16 px-2 py-1.5 text-center rounded-lg border border-stone-300 bg-white text-stone-800 font-semibold"
              value={servings}
              onChange={(event) =>
                updateServings(Number.parseInt(event.target.value, 10) || 1)
              }
            />
            <span className="text-sm text-stone-600">servings</span>
            <button
              type="button"
              className="p-2 rounded-full bg-white border border-stone-200 text-stone-700 hover:bg-stone-100 transition-colors"
              onClick={() => updateServings(servings + 1)}
              aria-label="Increase servings"
            >
              <Plus size={16} />
            </button>
          </div>
          <p className="text-xs text-stone-500 sm:text-right">
            Wake lock: {wakeLockActive ? 'active' : 'inactive'}
          </p>
        </div>

        <section>
          <h3 className="text-3xl font-bold text-emerald-800 mb-6 border-b-2 border-emerald-100 pb-2 inline-block">
            Ingredients
          </h3>
          <div className="space-y-4">
            {recipe.ingredients.map((ingredient, index) => {
              const scaledQuantity = scaleIngredientQuantity(
                ingredient.quantity,
                baseServings,
                servings
              );
              const quantity =
                scaledQuantity ??
                (typeof ingredient.quantity === 'number'
                  ? ingredient.quantity.toString()
                  : ingredient.quantity);
              const unit =
                ingredient.unit &&
                ingredient.unit !== 'piece' &&
                ingredient.unit !== 'universal'
                  ? ingredient.unit
                  : '';

              return (
                <button
                  key={`${ingredient.name}-${index}`}
                  onClick={() => toggleIngredient(index)}
                  className={`w-full flex items-center gap-6 p-6 rounded-2xl text-left transition-all ${
                    checkedIngredients.has(index)
                      ? 'bg-stone-50 text-stone-400 line-through decoration-2'
                      : 'bg-white border-2 border-stone-100 shadow-sm hover:border-emerald-200'
                  }`}
                >
                  {checkedIngredients.has(index) ? (
                    <CheckCircle
                      size={32}
                      className="text-emerald-500 shrink-0"
                    />
                  ) : (
                    <Circle size={32} className="text-stone-300 shrink-0" />
                  )}
                  <span className="text-2xl font-medium">
                    {quantity} {unit} {ingredient.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <h3 className="text-3xl font-bold text-emerald-800 mb-6 border-b-2 border-emerald-100 pb-2 inline-block">
            Instructions
          </h3>
          <div className="space-y-6">
            {recipe.instructions.map((rawInstruction, index) => {
              const instruction = getInstructionText(rawInstruction);

              return (
                <button
                  key={index}
                  onClick={() => toggleStep(index)}
                  className={`w-full flex items-start gap-6 p-8 rounded-3xl text-left transition-all group ${
                    checkedSteps.has(index)
                      ? 'bg-stone-50 text-stone-400 opacity-60'
                      : 'bg-emerald-50/50 border-2 border-transparent hover:border-emerald-200'
                  }`}
                >
                  <div
                    className={`flex items-center justify-center w-12 h-12 rounded-full shrink-0 font-bold text-xl ${
                      checkedSteps.has(index)
                        ? 'bg-emerald-100 text-emerald-600'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {checkedSteps.has(index) ? (
                      <CheckCircle size={24} />
                    ) : (
                      index + 1
                    )}
                  </div>
                  <div className="flex-1 space-y-3">
                    <p
                      className={`text-2xl leading-relaxed ${
                        checkedSteps.has(index) ? '' : 'text-stone-800'
                      }`}
                    >
                      {instruction.text}
                    </p>
                    {instruction.image && (
                      <Image
                        src={instruction.image}
                        alt={`Step ${index + 1}`}
                        width={512}
                        height={288}
                        unoptimized
                        className="rounded-xl max-w-lg w-full object-cover max-h-72"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {recipe.instructions.length > 0 &&
          checkedSteps.size === recipe.instructions.length && (
            <div className="p-8 bg-emerald-100 rounded-3xl text-center animate-in zoom-in duration-500">
              <h4 className="text-4xl font-bold text-emerald-800 mb-2">
                Bon Appetit!
              </h4>
              <p className="text-emerald-700 text-xl">
                You&apos;ve completed this recipe.
              </p>
              <button
                onClick={onClose}
                className="mt-6 bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors"
              >
                Exit Cook Mode
              </button>
            </div>
          )}
      </div>
    </div>
  );
}

export function CookMode({ recipe, className }: CookModeProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className={`flex items-center justify-center gap-2 px-6 py-3 bg-stone-800 text-white rounded-xl hover:bg-stone-900 transition-all font-bold text-sm shadow-md whitespace-nowrap flex-1 ${className}`}
      >
        <Maximize2 size={18} /> Cook Mode
      </button>
    );
  }

  return <CookModeModal recipe={recipe} onClose={() => setIsOpen(false)} />;
}
