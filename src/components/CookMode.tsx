'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, ChefHat, Timer, X } from 'lucide-react';
import { convertIngredient, convertStepText, type IngredientInput, type MeasureSystem } from '@/lib/measures';
import { KitchenProvider, useKitchen } from './kitchen/KitchenContext';
import { MeasureToggle } from './kitchen/MeasureToggle';
import { ServingsStepper } from './RecipeIngredients';
import { CookTimerPanel, useCookTimers } from './kitchen/CookTimers';
import { findStepDurations } from '@/lib/step-timers';

interface CookModeInstruction {
  text: string;
  image?: string;
}

interface CookModeRecipe {
  title: string;
  ingredients: IngredientInput[];
  instructions: Array<string | CookModeInstruction>;
  baseServings?: number;
  measureSystem?: MeasureSystem;
}

interface CookModeProps {
  recipe: CookModeRecipe;
  className?: string;
}

interface CookProgress {
  ingredients: number[];
  step: number;
}

type WakeLockStatus = 'off' | 'on' | 'unsupported' | 'failed';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function toInstruction(instruction: string | CookModeInstruction): CookModeInstruction {
  return typeof instruction === 'string' ? { text: instruction } : instruction;
}

function progressKey(title: string) {
  return `cook-progress-${title}`;
}

function readProgress(title: string): CookProgress | null {
  try {
    const saved = window.localStorage.getItem(progressKey(title));
    if (!saved) return null;
    const parsed: unknown = JSON.parse(saved);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const record = parsed as Partial<CookProgress>;
    return {
      ingredients: Array.isArray(record.ingredients) ? record.ingredients.filter((n) => Number.isInteger(n)) : [],
      step: typeof record.step === 'number' && Number.isInteger(record.step) ? record.step : 0,
    };
  } catch {
    return null;
  }
}

function writeProgress(title: string, progress: CookProgress) {
  try {
    window.localStorage.setItem(progressKey(title), JSON.stringify(progress));
  } catch {
    // Storage may be unavailable; progress just won't survive a reload.
  }
}

function useWakeLock(enabled: boolean): WakeLockStatus {
  const [status, setStatus] = useState<WakeLockStatus>('off');
  const lockRef = useRef<WakeLockSentinel | null>(null);

  const release = useCallback(async () => {
    const lock = lockRef.current;
    lockRef.current = null;
    if (lock) {
      try {
        await lock.release();
      } catch {
        // Already released by the browser.
      }
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      void release();
      return;
    }
    let cancelled = false;
    const request = () => {
      if (!('wakeLock' in navigator) || lockRef.current) return;
      navigator.wakeLock
        .request('screen')
        .then((lock) => {
          if (cancelled) {
            void lock.release();
            return;
          }
          lockRef.current = lock;
          setStatus('on');
          lock.addEventListener?.('release', () => {
            lockRef.current = null;
          });
        })
        .catch(() => {
          if (!cancelled) setStatus('failed');
        });
    };
    request();
    const onVisible = () => {
      if (document.visibilityState === 'visible') request();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      void release();
    };
  }, [enabled, release]);

  if (!enabled) return 'off';
  if (typeof navigator !== 'undefined' && !('wakeLock' in navigator)) return 'unsupported';
  return status;
}

const WAKE_LOCK_MESSAGES: Record<WakeLockStatus, string> = {
  on: 'Your screen will stay on while Cook Mode is open.',
  off: 'Your screen may dim and lock as usual.',
  unsupported: "This browser can't keep the screen on. You may want to lengthen your screen timeout.",
  failed: "Couldn't keep the screen on (low battery mode can block it).",
};

function CookModeScreen({ recipe, onClose }: { recipe: CookModeRecipe; onClose: () => void }) {
  const kitchen = useKitchen();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [keepScreenOn, setKeepScreenOn] = useState(true);
  const wakeLock = useWakeLock(keepScreenOn);
  const timerApi = useCookTimers();
  const steps = recipe.instructions.map(toInstruction);
  const lastStep = Math.max(0, steps.length - 1);
  // Cook Mode only renders in the browser (after a click), so reading saved
  // progress in the initial state is safe.
  const [checked, setChecked] = useState<Set<number>>(() => new Set(readProgress(recipe.title)?.ingredients ?? []));
  const [step, setStep] = useState(() => Math.min(readProgress(recipe.title)?.step ?? 0, lastStep));

  useEffect(() => {
    writeProgress(recipe.title, { ingredients: Array.from(checked), step });
  }, [checked, step, recipe.title]);

  // Dialog behaviour: focus inside, Escape to close, Tab stays in the panel,
  // and the page behind does not scroll.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    panel?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  const toggleIngredient = (index: number) => {
    setChecked((previous) => {
      const next = new Set(previous);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const options = {
    source: kitchen?.source ?? recipe.measureSystem ?? 'metric',
    view: kitchen?.view ?? 'as-written',
    factor: kitchen?.factor ?? 1,
  };
  const current = steps[step];
  const finished = steps.length > 0 && step === lastStep;
  const currentText = current ? convertStepText(current.text, options) : '';
  const durations = current ? findStepDurations(currentText) : [];

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-[100] bg-stone-50 overflow-y-auto"
    >
      <div className="sticky top-0 z-10 bg-stone-50 border-b border-stone-200">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <ChefHat size={22} className="text-tomato-700 shrink-0" aria-hidden="true" />
            <h2 id={titleId} className="text-xl font-bold text-stone-900 truncate">
              <span className="sr-only">Cook Mode: </span>
              {recipe.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-stone-900 text-white font-semibold hover:bg-stone-700"
          >
            <X size={18} aria-hidden="true" /> Exit
          </button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-8">
        <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-3 font-semibold text-stone-800">
              <input
                type="checkbox"
                className="h-5 w-5 accent-tomato-600"
                checked={keepScreenOn}
                onChange={(event) => setKeepScreenOn(event.target.checked)}
              />
              Keep screen on
            </label>
            {kitchen && <ServingsStepper id="cook-mode-servings" />}
          </div>
          <p className="text-sm text-stone-600" role="status">
            {WAKE_LOCK_MESSAGES[wakeLock]}
          </p>
          {kitchen && <MeasureToggle />}
        </div>

        <section aria-labelledby="cook-ingredients-heading">
          <h3 id="cook-ingredients-heading" className="text-2xl font-bold text-stone-900 mb-3">
            Ingredients
          </h3>
          <ul className="space-y-2">
            {recipe.ingredients.map((ingredient, index) => {
              const shown = convertIngredient(ingredient, options);
              const done = checked.has(index);
              const text =
                [shown.quantity, shown.unit, shown.name].filter(Boolean).join(' ') +
                (shown.equivalent ? ` (${shown.equivalent})` : '');
              return (
                <li key={`${ingredient.name}-${index}`}>
                  <label
                    className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer text-xl ${
                      done ? 'border-stone-200 bg-stone-100 text-stone-500 line-through' : 'border-stone-200 bg-white text-stone-900'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="h-6 w-6 shrink-0 accent-emerald-600"
                      checked={done}
                      onChange={() => toggleIngredient(index)}
                    />
                    <span>{text}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="cook-method-heading">
          <h3 id="cook-method-heading" className="text-2xl font-bold text-stone-900 mb-3">
            Method
          </h3>
          <div className="mb-4">
            <CookTimerPanel api={timerApi} />
          </div>
          {current ? (
            <div className="rounded-2xl bg-white border-2 border-stone-900 p-6">
              <p className="text-sm font-semibold uppercase tracking-wider text-tomato-700 mb-2" aria-live="polite">
                Step {step + 1} of {steps.length}
              </p>
              <p className="text-2xl leading-relaxed text-stone-900">{currentText}</p>
              {durations.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {durations.map((duration) => {
                    const running = timerApi.timers.some(
                      (timer) => timer.step === step + 1 && timer.seconds === duration.seconds && !timer.finished
                    );
                    return (
                      <button
                        key={duration.seconds}
                        type="button"
                        onClick={() => timerApi.start(step + 1, duration.seconds)}
                        disabled={running}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-tomato-600 text-tomato-800 font-semibold hover:bg-tomato-50 disabled:opacity-60"
                      >
                        <Timer size={18} aria-hidden="true" />
                        {running ? `${duration.label} timer running` : `Start a ${duration.label} timer`}
                      </button>
                    );
                  })}
                </div>
              )}
              {current.image && (
                <Image
                  src={current.image}
                  alt={`Step ${step + 1}`}
                  width={512}
                  height={288}
                  unoptimized
                  className="mt-4 rounded-xl w-full object-cover max-h-72"
                />
              )}
              <div className="mt-6 flex justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep((value) => Math.max(0, value - 1))}
                  disabled={step === 0}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-stone-300 font-semibold text-stone-800 disabled:opacity-40"
                >
                  <ArrowLeft size={20} aria-hidden="true" /> Back
                </button>
                {finished ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                  >
                    Done, enjoy
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStep((value) => Math.min(lastStep, value + 1))}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-tomato-600 text-white font-semibold hover:bg-tomato-700"
                  >
                    Next step <ArrowRight size={20} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <p className="text-stone-600">This recipe has no method steps yet.</p>
          )}
          {steps.length > 1 && (
            <ol className="mt-4 flex flex-wrap gap-2" aria-label="Jump to a step">
              {steps.map((_, index) => (
                <li key={index}>
                  <button
                    type="button"
                    onClick={() => setStep(index)}
                    aria-current={index === step ? 'step' : undefined}
                    aria-label={`Go to step ${index + 1}`}
                    className={`h-10 w-10 rounded-full font-semibold ${
                      index === step
                        ? 'bg-stone-900 text-white'
                        : index < step
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-white border border-stone-300 text-stone-700'
                    }`}
                  >
                    {index + 1}
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

export function CookMode({ recipe, className = '' }: CookModeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const kitchen = useKitchen();
  const close = useCallback(() => setIsOpen(false), []);

  const screen = <CookModeScreen recipe={recipe} onClose={close} />;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-stone-900 text-white rounded-full hover:bg-stone-700 transition-colors font-semibold whitespace-nowrap ${className}`}
      >
        <ChefHat size={18} aria-hidden="true" /> Cook Mode
      </button>
      {isOpen &&
        (kitchen ? (
          screen
        ) : (
          <KitchenProvider source={recipe.measureSystem ?? 'metric'} baseServings={recipe.baseServings ?? 4}>
            {screen}
          </KitchenProvider>
        ))}
    </>
  );
}
