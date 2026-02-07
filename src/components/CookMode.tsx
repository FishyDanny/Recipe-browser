'use client';

import { useState, useEffect } from 'react';
import { X, CheckCircle, Circle, Maximize2 } from 'lucide-react';

interface CookModeProps {
  recipe: {
    title: string;
    ingredients: { name: string; quantity: string; unit?: string }[];
    instructions: string[];
  };
  className?: string;
}

function CookModeModal({
  recipe,
  onClose,
}: {
  recipe: CookModeProps['recipe'];
  onClose: () => void;
}) {
  const [wakeLock, setWakeLock] = useState<WakeLockSentinel | null>(null);

  // State for tracking progress
  const [checkedIngredients, setCheckedIngredients] = useState<Set<number>>(
    new Set()
  );
  const [checkedSteps, setCheckedSteps] = useState<Set<number>>(new Set());

  // Toggle Wake Lock
  useEffect(() => {
    const requestWakeLock = async () => {
      if ('wakeLock' in navigator) {
        try {
          const lock = await navigator.wakeLock.request('screen');
          setWakeLock(lock);
        } catch (err) {
          console.error(`Wake Lock failed: ${err}`);
        }
      }
    };

    const releaseWakeLock = async () => {
      if (wakeLock) {
        await wakeLock.release();
        setWakeLock(null);
      }
    };

    requestWakeLock();

    return () => {
      releaseWakeLock();
    };
  }, []); // Run once on mount

  // Persistence (Local Storage) - Load on mount
  useEffect(() => {
    const saved = localStorage.getItem(`cook-progress-${recipe.title}`);
    if (saved) {
      const { ingredients, steps } = JSON.parse(saved);
      // eslint-disable-next-line react-hooks/exhaustive-deps
      setCheckedIngredients(new Set(ingredients));
      setCheckedSteps(new Set(steps));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipe.title]);

  const saveProgress = (ingredients: Set<number>, steps: Set<number>) => {
    localStorage.setItem(
      `cook-progress-${recipe.title}`,
      JSON.stringify({
        ingredients: Array.from(ingredients),
        steps: Array.from(steps),
      })
    );
  };

  const toggleIngredient = (index: number) => {
    const next = new Set(checkedIngredients);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setCheckedIngredients(next);
    saveProgress(next, checkedSteps);
  };

  const toggleStep = (index: number) => {
    const next = new Set(checkedSteps);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setCheckedSteps(next);
    saveProgress(checkedIngredients, next);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-white overflow-y-auto animate-in slide-in-from-bottom-10 duration-300">
      {/* Header */}
      <div className="sticky top-0 bg-white/90 backdrop-blur-md border-b border-stone-100 p-4 flex justify-between items-center z-10">
        <h2 className="text-xl font-bold text-stone-800 truncate pr-4">
          {recipe.title}
        </h2>
        <button
          onClick={onClose}
          className="p-2 bg-stone-100 rounded-full hover:bg-stone-200 transition-colors"
        >
          <X size={24} className="text-stone-600" />
        </button>
      </div>

      <div className="container mx-auto px-6 py-8 max-w-3xl space-y-12">
        {/* Ingredients Section */}
        <section>
          <h3 className="text-3xl font-bold text-emerald-800 mb-6 border-b-2 border-emerald-100 pb-2 inline-block">
            Ingredients
          </h3>
          <div className="space-y-4">
            {recipe.ingredients.map((ing, i) => (
              <button
                key={i}
                onClick={() => toggleIngredient(i)}
                className={`w-full flex items-center gap-6 p-6 rounded-2xl text-left transition-all ${
                  checkedIngredients.has(i)
                    ? 'bg-stone-50 text-stone-400 line-through decoration-2'
                    : 'bg-white border-2 border-stone-100 shadow-sm hover:border-emerald-200'
                }`}
              >
                {checkedIngredients.has(i) ? (
                  <CheckCircle
                    size={32}
                    className="text-emerald-500 shrink-0"
                  />
                ) : (
                  <Circle size={32} className="text-stone-300 shrink-0" />
                )}
                <span className="text-2xl font-medium">
                  {ing.quantity} {ing.unit} {ing.name}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Instructions Section */}
        <section>
          <h3 className="text-3xl font-bold text-emerald-800 mb-6 border-b-2 border-emerald-100 pb-2 inline-block">
            Instructions
          </h3>
          <div className="space-y-6">
            {recipe.instructions.map((step, i) => (
              <button
                key={i}
                onClick={() => toggleStep(i)}
                className={`w-full flex items-start gap-6 p-8 rounded-3xl text-left transition-all group ${
                  checkedSteps.has(i)
                    ? 'bg-stone-50 text-stone-400 opacity-60'
                    : 'bg-emerald-50/50 border-2 border-transparent hover:border-emerald-200'
                }`}
              >
                <div
                  className={`flex items-center justify-center w-12 h-12 rounded-full shrink-0 font-bold text-xl ${
                    checkedSteps.has(i)
                      ? 'bg-emerald-100 text-emerald-600'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {checkedSteps.has(i) ? <CheckCircle size={24} /> : i + 1}
                </div>
                <p
                  className={`text-2xl leading-relaxed ${checkedSteps.has(i) ? '' : 'text-stone-800'}`}
                >
                  {step}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Completion Message */}
        {checkedSteps.size === recipe.instructions.length && (
          <div className="p-8 bg-emerald-100 rounded-3xl text-center animate-in zoom-in duration-500">
            <h4 className="text-4xl font-bold text-emerald-800 mb-2">
              Bon App&eacute;tit! 👨‍🍳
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
