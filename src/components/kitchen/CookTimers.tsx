'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, Timer, X } from 'lucide-react';
import { formatCountdown, formatDuration } from '@/lib/step-timers';

export interface CookTimer {
  id: string;
  /** Step number as the cook sees it (1-based). */
  step: number;
  seconds: number;
  /** When it will finish, while running. */
  endsAt: number | null;
  /** Time left, while paused or finished. */
  remainingMs: number;
  finished: boolean;
}

export interface CookTimersApi {
  timers: CookTimer[];
  now: number;
  announcement: string;
  start: (step: number, seconds: number) => void;
  pause: (id: string) => void;
  resume: (id: string) => void;
  clear: (id: string) => void;
}

/** Three short beeps through Web Audio, where the browser allows it. */
function beep(): void {
  try {
    const AudioContextClass = window.AudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    [0, 0.35, 0.7].forEach((offset) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = 880;
      gain.gain.value = 0.2;
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(context.currentTime + offset);
      oscillator.stop(context.currentTime + offset + 0.2);
    });
    window.setTimeout(() => void context.close().catch(() => undefined), 1500);
  } catch {
    // No sound available; the on-screen and spoken messages still show.
  }
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    // Vibration is optional.
  }
}

/**
 * Timers for Cook Mode. They live as long as Cook Mode is open, so they keep
 * running while the cook moves between steps.
 */
export function useCookTimers(): CookTimersApi {
  const [timers, setTimers] = useState<CookTimer[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [announcement, setAnnouncement] = useState('');
  const counter = useRef(0);
  const timersRef = useRef<CookTimer[]>(timers);
  const running = timers.some((timer) => timer.endsAt !== null && !timer.finished);

  useEffect(() => {
    timersRef.current = timers;
  }, [timers]);

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      const at = Date.now();
      setNow(at);
      const done = timersRef.current.filter((timer) => !timer.finished && timer.endsAt !== null && timer.endsAt <= at);
      if (done.length === 0) return;
      const doneIds = new Set(done.map((timer) => timer.id));
      setTimers((current) =>
        current.map((timer) => (doneIds.has(timer.id) ? { ...timer, finished: true, endsAt: null, remainingMs: 0 } : timer))
      );
      setAnnouncement(
        done.map((timer) => `Time's up: the ${formatDuration(timer.seconds)} timer for step ${timer.step} has finished.`).join(' ')
      );
      beep();
    }, 250);
    return () => window.clearInterval(interval);
  }, [running]);

  const start = useCallback((step: number, seconds: number) => {
    counter.current += 1;
    const startedAt = Date.now();
    setNow(startedAt);
    setTimers((current) => [
      ...current,
      { id: `timer-${counter.current}`, step, seconds, endsAt: startedAt + seconds * 1000, remainingMs: seconds * 1000, finished: false },
    ]);
    setAnnouncement(`Started a ${formatDuration(seconds)} timer for step ${step}.`);
  }, []);

  const pause = useCallback((id: string) => {
    const at = Date.now();
    setTimers((current) =>
      current.map((timer) =>
        timer.id === id && timer.endsAt !== null ? { ...timer, remainingMs: Math.max(0, timer.endsAt - at), endsAt: null } : timer
      )
    );
  }, []);

  const resume = useCallback((id: string) => {
    const at = Date.now();
    setNow(at);
    setTimers((current) =>
      current.map((timer) =>
        timer.id === id && timer.endsAt === null && !timer.finished ? { ...timer, endsAt: at + timer.remainingMs } : timer
      )
    );
  }, []);

  const clear = useCallback((id: string) => {
    setTimers((current) => current.filter((timer) => timer.id !== id));
  }, []);

  return { timers, now, announcement, start, pause, resume, clear };
}

export function remainingFor(timer: CookTimer, now: number): number {
  if (timer.finished) return 0;
  return timer.endsAt !== null ? Math.max(0, timer.endsAt - now) : timer.remainingMs;
}

/** The list of timers, shown at the top of Cook Mode so they stay in view. */
export function CookTimerPanel({ api }: { api: CookTimersApi }) {
  const { timers, now, announcement, pause, resume, clear } = api;
  return (
    <>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
      {timers.length > 0 && (
        <section aria-label="Timers" className="rounded-2xl border border-stone-200 bg-white p-4">
          <h3 className="text-lg font-bold text-stone-900 inline-flex items-center gap-2">
            <Timer size={20} className="text-tomato-700" aria-hidden="true" /> Timers
          </h3>
          <ul className="mt-3 space-y-2">
            {timers.map((timer) => {
              const label = `${formatDuration(timer.seconds)} timer for step ${timer.step}`;
              const paused = !timer.finished && timer.endsAt === null;
              return (
                <li
                  key={timer.id}
                  className={`flex flex-wrap items-center gap-3 rounded-xl px-3 py-2 ${
                    timer.finished ? 'bg-tomato-50 border border-tomato-300' : 'bg-stone-50 border border-stone-200'
                  }`}
                >
                  <span className="text-stone-700">Step {timer.step}</span>
                  <span
                    className={`text-2xl font-bold ${timer.finished ? 'text-tomato-800' : 'font-mono tabular-nums text-stone-900'}`}
                    aria-label={timer.finished ? `${label}: finished` : `${label}: ${formatCountdown(remainingFor(timer, now))} left`}
                  >
                    {timer.finished ? "Time's up" : formatCountdown(remainingFor(timer, now))}
                  </span>
                  {paused && <span className="text-sm text-stone-600">Paused</span>}
                  <span className="ml-auto flex gap-2">
                    {!timer.finished &&
                      (paused ? (
                        <button
                          type="button"
                          onClick={() => resume(timer.id)}
                          aria-label={`Resume the ${label}`}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-stone-300 bg-white font-semibold text-stone-800"
                        >
                          <Play size={16} aria-hidden="true" /> Resume
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => pause(timer.id)}
                          aria-label={`Pause the ${label}`}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-stone-300 bg-white font-semibold text-stone-800"
                        >
                          <Pause size={16} aria-hidden="true" /> Pause
                        </button>
                      ))}
                    <button
                      type="button"
                      onClick={() => clear(timer.id)}
                      aria-label={`Clear the ${label}`}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-stone-300 bg-white font-semibold text-stone-800"
                    >
                      <X size={16} aria-hidden="true" /> Clear
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
