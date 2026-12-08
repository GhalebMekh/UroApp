/**
 * Android's system Back (button or edge gesture). UroApp navigates by state,
 * not browser history, so without this Back would quit the app from any screen.
 *
 * Handlers form a stack: an open overlay (layer 1) closes before the screen
 * goes back (layer 0); among equal layers the newest wins. With nothing to
 * handle it, Back sends the app to the background, as Android apps do on
 * their home screen. On iOS and the web this does nothing.
 */
import { useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';

export const LAYER_SCREEN = 0;
export const LAYER_OVERLAY = 1;

interface Entry {
  id: number;
  layer: number;
  run: () => void;
}

let entries: Entry[] = [];
let nextId = 1;

/** The handler Back should run now, or undefined if none is registered. */
export function topBackHandler(): (() => void) | undefined {
  let best: Entry | undefined;
  for (const e of entries) if (!best || e.layer > best.layer || (e.layer === best.layer && e.id > best.id)) best = e;
  return best?.run;
}

export function pushBackHandler(layer: number, run: () => void): () => void {
  const id = nextId++;
  entries.push({ id, layer, run });
  return () => {
    entries = entries.filter((e) => e.id !== id);
  };
}

/** Registers `handler` for Back while `enabled`. The latest handler is always called. */
export function useBackHandler(handler: () => void, enabled = true, layer = LAYER_OVERLAY): void {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!enabled) return;
    return pushBackHandler(layer, () => ref.current());
  }, [enabled, layer]);
}

let started = false;

/** Call once at startup. Listens only on Android. */
export function initBackButton(): void {
  if (started || Capacitor.getPlatform() !== 'android') return;
  started = true;
  // Don't await the plugin object itself (a Capacitor proxy); awaiting the call is fine.
  void App.addListener('backButton', () => {
    const run = topBackHandler();
    if (run) run();
    else void App.minimizeApp();
  });
}
