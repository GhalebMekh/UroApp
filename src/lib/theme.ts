/**
 * Light or dark (owner 2026-12-10: "I want light mode"). Dark stays the default
 * so nothing changes for anyone who has not chosen. "Device" follows the phone's
 * own setting. Colours live in index.css; this sets data-theme on <html>.
 */
import { useSyncExternalStore } from 'react';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { getJSON, setJSON } from './storage';

export const THEMES = [
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
  { id: 'system', label: 'Device' },
] as const;
export type Theme = (typeof THEMES)[number]['id'];

const KEY = 'uroapp.theme.v1';
let current: Theme = 'dark';
const listeners = new Set<() => void>();
const media = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;

export const isTheme = (v: unknown): v is Theme => THEMES.some((t) => t.id === v);

function paint() {
  if (typeof document === 'undefined') return;
  const light = current === 'light' || (current === 'system' && !!media?.matches);
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#E8ECF2' : '#0C1220');
  // Android status and gesture bar icons: dark on the light theme, white on dark
  // (capacitor.config starts them white). iOS keeps its Info.plist style for now:
  // UIViewControllerBasedStatusBarAppearance is off there, so this call would not apply.
  if (Capacitor.getPlatform() === 'android') {
    SystemBars.setStyle({ style: light ? SystemBarsStyle.Light : SystemBarsStyle.Dark }).catch(() => {});
  }
}

function apply(t: Theme) {
  current = t;
  paint();
  listeners.forEach((l) => l());
}

media?.addEventListener?.('change', () => {
  if (current === 'system') paint();
});

/** Read the saved theme once at start-up. */
export async function initTheme(): Promise<void> {
  const saved = await getJSON<unknown>(KEY, null);
  if (isTheme(saved)) apply(saved);
  else paint();
}

export function setTheme(t: Theme) {
  apply(t);
  void setJSON(KEY, t);
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => current,
  );
}
