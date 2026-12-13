/**
 * Asking for an App Store rating (owner, 2026-12-13).
 *
 * Apple's own prompt, so iOS decides whether it appears (at most three times a
 * year) and never tells the app what was chosen. It is only requested when the
 * app has been used on several days and the user has just come back to Home
 * from a reference screen. Never at launch, and never after Residency, which
 * holds the on-call pathways and the ward list.
 *
 * iOS only for now: Google Play needs its own review library.
 */
import { useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import type { Screen } from '@/navigation';
import { getJSON, setJSON } from './storage';

const KEY = 'uroapp.rating.v1';
export const MIN_DAYS = 5;
const ASK_AGAIN_MS = 120 * 86_400_000;
/** A pause on Home, so the prompt never lands under a finger. */
const SETTLE_MS = 1500;

export const APP_STORE_REVIEW_URL = 'https://apps.apple.com/app/id6829262342?action=write-review';

export interface RatingState {
  /** Different days the app was opened on, counted up to MIN_DAYS. */
  days: number;
  /** yyyy-mm-dd of the last day counted. */
  lastDay: string;
  /** When the prompt was last requested (ms), 0 if never. */
  askedAt: number;
}

export function normalizeRating(raw: unknown): RatingState {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
  return { days: num(r.days), lastDay: typeof r.lastDay === 'string' ? r.lastDay : '', askedAt: num(r.askedAt) };
}

/** Count today once. */
export function countDay(s: RatingState, today: string): RatingState {
  return s.lastDay === today ? s : { ...s, days: Math.min(s.days + 1, MIN_DAYS), lastDay: today };
}

const CALM: ReadonlySet<Screen> = new Set<Screen>([
  'calculators', 'calculator', 'guidelines', 'instruments', 'imaging', 'drugs', 'trials', 'articles', 'conferences', 'rehearsal',
]);

/** `from`: the last screen that wasn't a hub. */
export function shouldAsk(s: RatingState, from: Screen | null, now: number): boolean {
  return s.days >= MIN_DAYS && from !== null && CALM.has(from) && (s.askedAt === 0 || now - s.askedAt >= ASK_AGAIN_MS);
}

export const ratingSupported = () => Capacitor.getPlatform() === 'ios';

const localDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Runs once, in App. `busy`: something is open over the page (search). */
export function useRatingPrompt(screen: Screen, busy: boolean): void {
  const from = useRef<Screen | null>(null);

  useEffect(() => {
    if (!ratingSupported()) return;
    const count = async () => {
      const s = normalizeRating(await getJSON<unknown>(KEY, null));
      const next = countDay(s, localDay(new Date()));
      if (next !== s) await setJSON(KEY, next);
    };
    void count();
    // The app often stays in memory for days, so coming back to it counts too.
    const onShow = () => document.visibilityState === 'visible' && void count();
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, []);

  useEffect(() => {
    if (!ratingSupported()) return;
    if (screen !== 'home') {
      // A hub on the way back to Home doesn't change what the user was just doing.
      if (screen !== 'clinical' && screen !== 'academic') from.current = screen;
      return;
    }
    if (busy) return;
    const timer = window.setTimeout(() => {
      const came = from.current;
      from.current = null;
      void (async () => {
        const s = normalizeRating(await getJSON<unknown>(KEY, null));
        if (!shouldAsk(s, came, Date.now())) return;
        await setJSON(KEY, { ...s, askedAt: Date.now() });
        const { UroNative } = await import('./native');
        await UroNative.requestReview();
      })().catch(() => {
        /* no prompt this time */
      });
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [screen, busy]);
}
