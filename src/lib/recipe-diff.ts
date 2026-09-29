/**
 * "What changed" between two versions of a recipe, usually a remix and the
 * recipe it came from. Pure functions so the comparison page and the tests
 * share one implementation.
 */
import { convertIngredient, type IngredientInput, type MeasureSystem } from './measures';

export interface DiffableRecipe {
  title: string;
  servings: number;
  prepTime: number | null;
  cookTime: number | null;
  measureSystem: MeasureSystem;
  ingredients: IngredientInput[];
  instructions: string[];
}

export type ChangeKind = 'same' | 'changed' | 'added' | 'removed';

export interface IngredientChange {
  kind: ChangeKind;
  name: string;
  /** Amount in the earlier version, e.g. "500 ml". */
  before?: string;
  /** Amount in the later version. */
  after?: string;
}

export interface StepChange {
  kind: ChangeKind;
  text: string;
  /** For a changed step, how it read before. */
  before?: string;
}

export interface DetailChange {
  label: string;
  before: string;
  after: string;
}

export interface RecipeDiff {
  details: DetailChange[];
  ingredients: IngredientChange[];
  steps: StepChange[];
  counts: {
    ingredientsAdded: number;
    ingredientsRemoved: number;
    ingredientsChanged: number;
    stepsAdded: number;
    stepsRemoved: number;
    stepsChanged: number;
  };
}

export function normaliseForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function describeAmount(ingredient: IngredientInput, source: MeasureSystem): string {
  const shown = convertIngredient(ingredient, { source, view: 'as-written' });
  return [shown.quantity, shown.unit].filter(Boolean).join(' ') || 'no amount';
}

function describeMinutes(minutes: number | null): string {
  if (!minutes) return 'not set';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

export function diffIngredients(
  before: IngredientInput[],
  after: IngredientInput[],
  beforeSystem: MeasureSystem = 'metric',
  afterSystem: MeasureSystem = beforeSystem
): IngredientChange[] {
  const remaining = new Map<string, IngredientInput[]>();
  for (const ingredient of before) {
    const key = normaliseForMatch(ingredient.name);
    remaining.set(key, [...(remaining.get(key) ?? []), ingredient]);
  }

  const changes: IngredientChange[] = after.map((ingredient) => {
    const key = normaliseForMatch(ingredient.name);
    const matches = remaining.get(key);
    const match = matches?.shift();
    const afterAmount = describeAmount(ingredient, afterSystem);
    if (!match) {
      return { kind: 'added', name: ingredient.name, after: afterAmount };
    }
    const beforeAmount = describeAmount(match, beforeSystem);
    return {
      kind: beforeAmount === afterAmount && beforeSystem === afterSystem ? 'same' : 'changed',
      name: ingredient.name,
      before: beforeAmount,
      after: afterAmount,
    };
  });

  for (const ingredients of remaining.values()) {
    for (const ingredient of ingredients) {
      changes.push({ kind: 'removed', name: ingredient.name, before: describeAmount(ingredient, beforeSystem) });
    }
  }

  return changes;
}

function wordSet(text: string): Set<string> {
  return new Set(normaliseForMatch(text).split(' ').filter((word) => word.length > 2));
}

/** Share of distinct words two steps have in common (Jaccard index). */
export function stepSimilarity(a: string, b: string): number {
  const left = wordSet(a);
  const right = wordSet(b);
  if (left.size === 0 && right.size === 0) return 1;
  let shared = 0;
  for (const word of left) if (right.has(word)) shared += 1;
  return shared / (left.size + right.size - shared);
}

const SIMILAR_STEP_THRESHOLD = 0.25;

/**
 * Within a run of removed steps followed by added steps, pairs each added
 * step with the most similar removed one, so a reworded step shows as
 * "changed" instead of one removal plus one addition.
 */
function pairRewrittenSteps(changes: StepChange[]): StepChange[] {
  const result: StepChange[] = [];
  let i = 0;
  while (i < changes.length) {
    if (changes[i].kind !== 'removed' && changes[i].kind !== 'added') {
      result.push(changes[i]);
      i += 1;
      continue;
    }
    const removed: StepChange[] = [];
    const added: StepChange[] = [];
    while (i < changes.length && (changes[i].kind === 'removed' || changes[i].kind === 'added')) {
      (changes[i].kind === 'removed' ? removed : added).push(changes[i]);
      i += 1;
    }
    const used = new Set<number>();
    const paired: StepChange[] = added.map((step) => {
      let best = -1;
      let bestScore = SIMILAR_STEP_THRESHOLD;
      removed.forEach((candidate, index) => {
        if (used.has(index)) return;
        const score = stepSimilarity(candidate.text, step.text);
        if (score >= bestScore) {
          best = index;
          bestScore = score;
        }
      });
      if (best === -1) return step;
      used.add(best);
      return { kind: 'changed', text: step.text, before: removed[best].text };
    });
    removed.forEach((step, index) => {
      if (!used.has(index)) result.push(step);
    });
    result.push(...paired);
  }
  return result;
}

/**
 * Line diff of method steps: longest common subsequence on normalised text,
 * then reworded steps are paired up as changes.
 */
export function diffSteps(before: string[], after: string[]): StepChange[] {
  const a = before.map(normaliseForMatch);
  const b = after.map(normaliseForMatch);
  const lengths: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));

  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lengths[i][j] = a[i] === b[j] ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }

  const changes: StepChange[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      changes.push({ kind: 'same', text: after[j] });
      i += 1;
      j += 1;
    } else if (lengths[i + 1][j] >= lengths[i][j + 1]) {
      changes.push({ kind: 'removed', text: before[i] });
      i += 1;
    } else {
      changes.push({ kind: 'added', text: after[j] });
      j += 1;
    }
  }
  while (i < a.length) {
    changes.push({ kind: 'removed', text: before[i] });
    i += 1;
  }
  while (j < b.length) {
    changes.push({ kind: 'added', text: after[j] });
    j += 1;
  }
  return pairRewrittenSteps(changes);
}

export function diffRecipes(before: DiffableRecipe, after: DiffableRecipe): RecipeDiff {
  const details: DetailChange[] = [];
  const addDetail = (label: string, a: string, b: string) => {
    if (a !== b) details.push({ label, before: a, after: b });
  };
  addDetail('Name', before.title, after.title);
  addDetail('Serves', String(before.servings), String(after.servings));
  addDetail('Prep time', describeMinutes(before.prepTime), describeMinutes(after.prepTime));
  addDetail('Cook time', describeMinutes(before.cookTime), describeMinutes(after.cookTime));
  addDetail(
    'Measures',
    before.measureSystem === 'us' ? 'US cups' : 'Australian',
    after.measureSystem === 'us' ? 'US cups' : 'Australian'
  );

  const ingredients = diffIngredients(before.ingredients, after.ingredients, before.measureSystem, after.measureSystem);
  const steps = diffSteps(before.instructions, after.instructions);

  return {
    details,
    ingredients,
    steps,
    counts: {
      ingredientsAdded: ingredients.filter((change) => change.kind === 'added').length,
      ingredientsRemoved: ingredients.filter((change) => change.kind === 'removed').length,
      ingredientsChanged: ingredients.filter((change) => change.kind === 'changed').length,
      stepsAdded: steps.filter((change) => change.kind === 'added').length,
      stepsRemoved: steps.filter((change) => change.kind === 'removed').length,
      stepsChanged: steps.filter((change) => change.kind === 'changed').length,
    },
  };
}

/** One-line plain English summary, e.g. "2 ingredients added, 3 changed, 4 steps rewritten". */
export function summariseDiff(diff: RecipeDiff): string {
  const parts: string[] = [];
  const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
  const { ingredientsAdded, ingredientsRemoved, ingredientsChanged, stepsAdded, stepsRemoved, stepsChanged } = diff.counts;
  if (ingredientsAdded) parts.push(`${plural(ingredientsAdded, 'ingredient')} added`);
  if (ingredientsRemoved) parts.push(`${plural(ingredientsRemoved, 'ingredient')} removed`);
  if (ingredientsChanged) parts.push(`${plural(ingredientsChanged, 'amount')} changed`);
  if (stepsChanged) parts.push(`${plural(stepsChanged, 'step')} reworded`);
  if (stepsAdded) parts.push(plural(stepsAdded, 'new step'));
  if (stepsRemoved) parts.push(`${plural(stepsRemoved, 'step')} dropped`);
  if (diff.details.length) parts.push(diff.details.map((detail) => detail.label.toLowerCase()).join(', ') + ' changed');
  return parts.length ? parts.join(', ') : 'No changes yet';
}
