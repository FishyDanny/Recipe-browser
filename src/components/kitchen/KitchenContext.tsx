'use client';

import { createContext, useContext, useMemo, useState, useSyncExternalStore } from 'react';
import { availableViews, type MeasureSystem, type MeasureView } from '@/lib/measures';

export interface KitchenState {
  source: MeasureSystem;
  view: MeasureView;
  setView: (view: MeasureView) => void;
  baseServings: number;
  servings: number;
  setServings: (servings: number) => void;
  /** Multiplier from the servings the recipe was written for. */
  factor: number;
}

const KitchenContext = createContext<KitchenState | null>(null);

const PREFERENCE_KEY = 'recipebrowser:prefer-aussie-measures';
export const MAX_SERVINGS = 99;

interface KitchenProviderProps {
  source: MeasureSystem;
  baseServings: number;
  children: React.ReactNode;
}

function subscribeToNothing(): () => void {
  return () => {};
}

function readAussiePreference(): boolean {
  try {
    return window.localStorage.getItem(PREFERENCE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeAussiePreference(value: boolean) {
  try {
    window.localStorage.setItem(PREFERENCE_KEY, String(value));
  } catch {
    // Storage can be unavailable (private windows); the choice just isn't remembered.
  }
}

/**
 * Shares the chosen measures and servings between the ingredient list, the
 * method and Cook Mode, so all three always agree.
 */
export function KitchenProvider({ source, baseServings, children }: KitchenProviderProps) {
  const safeBase = baseServings > 0 ? baseServings : 4;
  // null until the cook picks a view on this page.
  const [chosenView, setViewState] = useState<MeasureView | null>(null);
  const [servings, setServingsState] = useState(safeBase);

  // A cook who chose the Aussie way once gets it by default on other US
  // recipes. Read after hydration (the server snapshot is always false).
  const prefersAussie = useSyncExternalStore(subscribeToNothing, readAussiePreference, () => false);
  const view: MeasureView = chosenView ?? (source === 'us' && prefersAussie ? 'australian' : 'as-written');

  const value = useMemo<KitchenState>(() => {
    const allowed = availableViews(source).map((option) => option.view);
    return {
      source,
      view,
      setView: (next) => {
        if (!allowed.includes(next)) return;
        setViewState(next);
        if (source === 'us') writeAussiePreference(next === 'australian');
      },
      baseServings: safeBase,
      servings,
      setServings: (next) => setServingsState(Math.min(MAX_SERVINGS, Math.max(1, Math.round(next) || 1))),
      factor: servings / safeBase,
    };
  }, [source, view, safeBase, servings]);

  return <KitchenContext.Provider value={value}>{children}</KitchenContext.Provider>;
}

export function useKitchen(): KitchenState | null {
  return useContext(KitchenContext);
}
