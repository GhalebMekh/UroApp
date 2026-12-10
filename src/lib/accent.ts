/**
 * Accent colour (owner feedback 2026-12-09: "more colour options, 2 at least").
 * Only the accent changes; the navy ground and the risk colours stay fixed so a
 * result always reads the same. Values live in index.css as CSS variables; this
 * sets data-accent on <html> and remembers the choice on the device.
 */
import { useSyncExternalStore } from 'react';
import { getJSON, setJSON } from './storage';

export const ACCENTS = [
  { id: 'violet', label: 'Violet', swatch: '#8B7CF6' },
  { id: 'blue', label: 'Ocean blue', swatch: '#6F9DF2' },
  { id: 'aqua', label: 'Aqua', swatch: '#4DB6C4' },
] as const;
export type Accent = (typeof ACCENTS)[number]['id'];

const KEY = 'uroapp.accent.v1';
let current: Accent = 'violet';
const listeners = new Set<() => void>();

export const isAccent = (v: unknown): v is Accent => ACCENTS.some((a) => a.id === v);

function apply(a: Accent) {
  current = a;
  if (typeof document !== 'undefined') document.documentElement.dataset.accent = a;
  listeners.forEach((l) => l());
}

/** Read the saved accent once at start-up. */
export async function initAccent(): Promise<void> {
  const saved = await getJSON<unknown>(KEY, null);
  if (isAccent(saved)) apply(saved);
}

export function setAccent(a: Accent) {
  apply(a);
  void setJSON(KEY, a);
}

export function useAccent(): Accent {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => current,
  );
}
