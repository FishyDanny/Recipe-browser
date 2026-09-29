/**
 * Finds cooking times in a method step ("simmer for 20 minutes", "bake 1 1/2
 * hours", "rest 30 secs", "2-3 minutes", "1 hour 15 minutes") so Cook Mode
 * can offer a timer. A range uses the longer time, so nothing comes out
 * underdone. Days and "overnight" are left alone: those are not bench timers.
 */

export interface StepDuration {
  seconds: number;
  /** Short label, e.g. "20 min" or "1 h 30 min". */
  label: string;
}

const WORD_NUMBERS: Record<string, number> = {
  a: 1,
  an: 1,
  another: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  forty: 40,
  'forty-five': 45,
  sixty: 60,
};

const UNIT_SECONDS: Array<[RegExp, number]> = [
  [/^(?:hours?|hrs?)$/i, 3600],
  [/^(?:minutes?|mins?)$/i, 60],
  [/^(?:seconds?|secs?)$/i, 1],
];

const MAX_SECONDS = 24 * 3600;

const NUMBER = String.raw`\d+\s+and\s+a\s+half|\d+\s*[½¼¾]|\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|½|¼|¾|` + Object.keys(WORD_NUMBERS).sort((a, b) => b.length - a.length).join('|');
const UNIT = String.raw`hours?|hrs?|minutes?|mins?|seconds?|secs?`;
const DURATION_PATTERN = new RegExp(
  String.raw`\b(half\s+an?\s+hour)\b|(?:\b|(?<=\s|^))(${NUMBER})(?:\s*(?:-|–|to|or)\s*(${NUMBER}))?\s*(?:more\s+)?(${UNIT})\b`,
  'gi'
);

function parseNumber(raw: string): number | null {
  const value = raw.trim().toLowerCase();
  if (value in WORD_NUMBERS) return WORD_NUMBERS[value];
  const vulgar: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75 };
  const withVulgar = /^(\d*)\s*([½¼¾])$/.exec(value);
  if (withVulgar) return Number(withVulgar[1] || 0) + vulgar[withVulgar[2]];
  const andAHalf = /^(\d+)\s+and\s+a\s+half$/.exec(value);
  if (andAHalf) return Number(andAHalf[1]) + 0.5;
  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(value);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const fraction = /^(\d+)\/(\d+)$/.exec(value);
  if (fraction) return Number(fraction[2]) === 0 ? null : Number(fraction[1]) / Number(fraction[2]);
  const number = Number.parseFloat(value);
  return Number.isFinite(number) ? number : null;
}

function unitSeconds(unit: string): number {
  return UNIT_SECONDS.find(([pattern]) => pattern.test(unit))?.[1] ?? 0;
}

export function formatDuration(totalSeconds: number): string {
  const seconds = Math.round(totalSeconds);
  if (seconds < 60) return `${seconds} sec`;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  const parts: string[] = [];
  if (hours) parts.push(`${hours} h`);
  if (minutes) parts.push(`${minutes} min`);
  if (rest) parts.push(`${rest} sec`);
  return parts.join(' ');
}

/** Clock-style countdown: "18:42" or "1:05:00". */
export function formatCountdown(milliseconds: number): string {
  const total = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  return hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

interface RawMatch {
  seconds: number;
  start: number;
  end: number;
  unit: number;
}

/** Every distinct time mentioned in a step, in the order they appear. */
export function findStepDurations(text: string): StepDuration[] {
  const matches: RawMatch[] = [];
  for (const match of text.matchAll(DURATION_PATTERN)) {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    if (match[1]) {
      matches.push({ seconds: 1800, start, end, unit: 60 });
      continue;
    }
    const first = parseNumber(match[2]);
    const second = match[3] ? parseNumber(match[3]) : null;
    const unit = unitSeconds(match[4]);
    if (first === null || unit === 0) continue;
    const amount = second !== null ? Math.max(first, second) : first;
    matches.push({ seconds: amount * unit, start, end, unit });
  }

  // "1 hour 15 minutes" or "1 hour and 15 minutes" is one time, not two.
  const combined: RawMatch[] = [];
  for (const match of matches) {
    const previous = combined[combined.length - 1];
    const between = previous ? text.slice(previous.end, match.start) : '';
    if (previous && previous.unit > match.unit && /^\s*(?:and\s+)?$/i.test(between)) {
      previous.seconds += match.seconds;
      previous.end = match.end;
      previous.unit = match.unit;
    } else {
      combined.push({ ...match });
    }
  }

  const seen = new Set<number>();
  const durations: StepDuration[] = [];
  for (const match of combined) {
    const seconds = Math.round(match.seconds);
    if (seconds <= 0 || seconds > MAX_SECONDS || seen.has(seconds)) continue;
    seen.add(seconds);
    durations.push({ seconds, label: formatDuration(seconds) });
  }
  return durations;
}
