import {
  addDays,
  dateKeyToUtcDate,
  formatDayLabel,
  formatWeekLabel,
  isDateKey,
  isValidPlanRange,
  localDateKey,
  startOfWeek,
  utcDateToKey,
  weekDays,
} from '../meal-plan';

describe('meal plan dates', () => {
  it('recognises real YYYY-MM-DD dates only', () => {
    expect(isDateKey('2026-09-30')).toBe(true);
    expect(isDateKey('2028-02-29')).toBe(true);
    expect(isDateKey('2026-02-30')).toBe(false);
    expect(isDateKey('2026-9-30')).toBe(false);
    expect(isDateKey('2026-09-30T00:00:00Z')).toBe(false);
  });

  it('reads the local calendar day, not the UTC one', () => {
    // 7 am on 30 September in Brisbane is still 29 September in UTC.
    const brisbaneMorning = new Date(2026, 8, 30, 7, 0, 0);
    expect(localDateKey(brisbaneMorning)).toBe('2026-09-30');
  });

  it('stores a day as midnight UTC and reads it back unchanged', () => {
    const stored = dateKeyToUtcDate('2026-09-30');
    expect(stored.toISOString()).toBe('2026-09-30T00:00:00.000Z');
    expect(utcDateToKey(stored)).toBe('2026-09-30');
  });

  it('starts weeks on Monday', () => {
    expect(startOfWeek('2026-09-30')).toBe('2026-09-28'); // Wednesday
    expect(startOfWeek('2026-09-28')).toBe('2026-09-28'); // Monday
    expect(startOfWeek('2026-10-04')).toBe('2026-09-28'); // Sunday
    expect(weekDays('2026-09-28')).toEqual([
      '2026-09-28',
      '2026-09-29',
      '2026-09-30',
      '2026-10-01',
      '2026-10-02',
      '2026-10-03',
      '2026-10-04',
    ]);
  });

  it('moves across months and daylight saving without drifting', () => {
    expect(addDays('2026-10-03', 1)).toBe('2026-10-04'); // NSW daylight saving starts
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-10-05', -7)).toBe('2026-09-28');
  });

  it('accepts ranges of 1 to 31 days, in order', () => {
    expect(isValidPlanRange('2026-09-28', '2026-10-04')).toBe(true);
    expect(isValidPlanRange('2026-09-28', '2026-09-28')).toBe(true);
    expect(isValidPlanRange('2026-10-04', '2026-09-28')).toBe(false);
    expect(isValidPlanRange('2026-09-01', '2026-10-15')).toBe(false);
    expect(isValidPlanRange('nope', '2026-10-04')).toBe(false);
  });

  it('labels days and weeks the Australian way', () => {
    expect(formatDayLabel('2026-09-30')).toMatch(/^Wed,? 30 Sept?$/);
    expect(formatWeekLabel('2026-09-28')).toMatch(/^28 Sept? to 4 Oct 2026$/);
  });
});
