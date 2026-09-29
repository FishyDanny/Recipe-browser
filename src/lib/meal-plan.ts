/**
 * Dates for the weekly meal plan. A plan entry belongs to a calendar day,
 * not an instant, so days travel as `YYYY-MM-DD` keys and are stored as
 * midnight UTC of that day. The browser works out "today" in the cook's own
 * time zone; the server never converts, so a Brisbane morning cannot land on
 * yesterday.
 */

export type MealTypeKey = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export const MEAL_TYPES: ReadonlyArray<{ key: MealTypeKey; label: string }> = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snack' },
];

export const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Longest range the plan APIs will read or turn into a shopping list. */
export const MAX_PLAN_RANGE_DAYS = 31;

/** True for a real calendar date written as YYYY-MM-DD. */
export function isDateKey(value: string): boolean {
  if (!DATE_KEY_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** The day a local date falls on, as YYYY-MM-DD in the local time zone. */
export function localDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Midnight UTC of a day key, which is how plan dates are stored. */
export function dateKeyToUtcDate(key: string): Date {
  return new Date(`${key}T00:00:00.000Z`);
}

/** The day key of a stored plan date. */
export function utcDateToKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(key: string, days: number): string {
  const date = dateKeyToUtcDate(key);
  date.setUTCDate(date.getUTCDate() + days);
  return utcDateToKey(date);
}

/** The Monday of the week a day falls in (Australian weeks start on Monday). */
export function startOfWeek(key: string): string {
  const weekday = dateKeyToUtcDate(key).getUTCDay(); // 0 is Sunday
  const sinceMonday = (weekday + 6) % 7;
  return addDays(key, -sinceMonday);
}

export function weekDays(mondayKey: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDays(mondayKey, index));
}

/** Whole days from `start` to `end`, inclusive of both. */
export function daysInRange(start: string, end: string): number {
  return Math.round((dateKeyToUtcDate(end).getTime() - dateKeyToUtcDate(start).getTime()) / 86_400_000) + 1;
}

/** A valid range for the plan APIs: both real dates, in order, at most 31 days. */
export function isValidPlanRange(start: string, end: string): boolean {
  if (!isDateKey(start) || !isDateKey(end)) return false;
  const days = daysInRange(start, end);
  return days >= 1 && days <= MAX_PLAN_RANGE_DAYS;
}

/** "Mon 29 Sep" for a day key, whatever the viewer's time zone. */
export function formatDayLabel(key: string): string {
  return dateKeyToUtcDate(key).toLocaleDateString('en-AU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

/** "29 Sep to 5 Oct 2026" for a week starting on a Monday. */
export function formatWeekLabel(mondayKey: string): string {
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', timeZone: 'UTC' };
  const first = dateKeyToUtcDate(mondayKey).toLocaleDateString('en-AU', options);
  const last = dateKeyToUtcDate(addDays(mondayKey, 6)).toLocaleDateString('en-AU', { ...options, year: 'numeric' });
  return `${first} to ${last}`;
}
