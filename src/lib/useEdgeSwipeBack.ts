import { useEffect, useRef } from 'react';

/** A swipe must start this close to the left edge… */
const EDGE_PX = 28;
/** …and travel this far right (or be flicked) to go back. */
const COMMIT_FRACTION = 0.33;
const FLICK_PX_PER_MS = 0.5;
/** Movement before we decide it is a horizontal swipe rather than a scroll. */
const LOCK_PX = 10;

const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * iOS-style back gesture: a swipe in from the left edge drags the page with
 * the finger (owner, 2026-12-12) and, past a third of the width or on a
 * flick, slides it off and calls `onBack`; otherwise it springs back. The
 * app routes screens in state (no browser history), so WKWebView's own back
 * gesture has nothing to go back to; this stands in for it.
 *
 * `target` is the element that moves (the page, not the bars).
 */
export function useEdgeSwipeBack(onBack: () => void, enabled: boolean, target?: () => HTMLElement | null): void {
  const backRef = useRef(onBack);
  backRef.current = onBack;
  const targetRef = useRef(target);
  targetRef.current = target;

  useEffect(() => {
    if (!enabled) return;
    let start: { x: number; y: number; t: number } | null = null;
    let tracking = false;
    let last = { x: 0, t: 0 };

    const el = () => targetRef.current?.() ?? null;
    const setX = (x: number, animate: boolean) => {
      const node = el();
      if (!node) return;
      node.style.transition = animate ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
      node.style.transform = x === 0 ? '' : `translate3d(${x}px, 0, 0)`;
    };

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      tracking = false;
      start = t && e.touches.length === 1 && t.clientX <= EDGE_PX ? { x: t.clientX, y: t.clientY, t: e.timeStamp } : null;
      if (start) last = { x: start.x, t: start.t };
    };
    const onMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!start || !t) return;
      const dx = t.clientX - start.x;
      const dy = Math.abs(t.clientY - start.y);
      if (!tracking) {
        if (Math.abs(dx) < LOCK_PX && dy < LOCK_PX) return;
        if (dx <= 0 || dy > dx) {
          start = null; // a scroll, not a back swipe
          return;
        }
        tracking = true;
      }
      last = { x: t.clientX, t: e.timeStamp };
      if (!reducedMotion()) setX(Math.max(0, dx), false);
    };
    const finish = (e: TouchEvent, cancelled: boolean) => {
      const t = e.changedTouches[0];
      if (!start || !tracking || !t) {
        start = null;
        return;
      }
      const dx = t.clientX - start.x;
      const v = (t.clientX - last.x) / Math.max(1, e.timeStamp - last.t);
      start = null;
      tracking = false;
      const width = window.innerWidth;
      const commit = !cancelled && (dx > width * COMMIT_FRACTION || (dx > 40 && v > FLICK_PX_PER_MS));
      if (!commit) {
        setX(0, true);
        return;
      }
      if (reducedMotion() || !el()) {
        backRef.current();
        return;
      }
      setX(width, true);
      window.setTimeout(() => {
        backRef.current();
        // The next screen renders in the same element: put it back in place.
        const node = el();
        if (node) {
          node.style.transition = 'none';
          node.style.transform = '';
        }
      }, 200);
    };
    const onEnd = (e: TouchEvent) => finish(e, false);
    const onCancel = (e: TouchEvent) => finish(e, true);

    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd, { passive: true });
    window.addEventListener('touchcancel', onCancel, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onCancel);
      const node = el();
      if (node) node.style.transform = '';
    };
  }, [enabled]);
}
