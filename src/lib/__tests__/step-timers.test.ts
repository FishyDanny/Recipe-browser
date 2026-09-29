import { findStepDurations, formatCountdown, formatDuration } from '../step-timers';

const seconds = (text: string) => findStepDurations(text).map((duration) => duration.seconds);

describe('findStepDurations', () => {
  it.each([
    ['Simmer for 20 minutes, stirring now and then.', [1200]],
    ['Bake 1 hour.', [3600]],
    ['Rest 30 secs before slicing.', [30]],
    ['Cook for 2-3 minutes each side.', [180]],
    ['Cook for 2 to 3 mins.', [180]],
    ['Braise 1 1/2 hours until tender.', [5400]],
    ['Roast 1½ hours.', [5400]],
    ['Bake for 1 hour 15 minutes.', [4500]],
    ['Bake for 1 hour and 15 minutes.', [4500]],
    ['Leave for half an hour.', [1800]],
    ['Rest for an hour, then slice.', [3600]],
    ['Microwave for ten seconds.', [10]],
    ['Fry 5 minutes, add stock, then simmer 25 minutes.', [300, 1500]],
    ['Cook 5 more minutes.', [300]],
    ['Bake at 180°C for 35-40 min.', [2400]],
    ['Cover and bake for 2 to 2 and a half hours, turning once.', [9000]],
    ['Stir in the garlic for another minute.', [60]],
  ])('reads %p', (text, expected) => {
    expect(seconds(text)).toEqual(expected);
  });

  it.each([
    'Chill overnight.',
    'Keeps for 3 days in the fridge.',
    'Preheat the oven to 180°C.',
    'Add 2 cups of stock.',
    'Serves 4.',
  ])('finds no timer in %p', (text) => {
    expect(findStepDurations(text)).toEqual([]);
  });

  it('lists each time once', () => {
    expect(seconds('Stir for 2 minutes, rest 2 minutes, stir 2 minutes.')).toEqual([120]);
  });

  it('labels durations plainly', () => {
    expect(findStepDurations('Bake 1 hour 30 minutes')[0].label).toBe('1 h 30 min');
  });
});

describe('formatting', () => {
  it('formats durations', () => {
    expect(formatDuration(45)).toBe('45 sec');
    expect(formatDuration(1200)).toBe('20 min');
    expect(formatDuration(3600)).toBe('1 h');
    expect(formatDuration(5430)).toBe('1 h 30 min 30 sec');
  });

  it('formats countdowns like a kitchen timer', () => {
    expect(formatCountdown(1_122_000)).toBe('18:42');
    expect(formatCountdown(3_900_000)).toBe('1:05:00');
    expect(formatCountdown(400)).toBe('0:01');
    expect(formatCountdown(-5)).toBe('0:00');
  });
});
