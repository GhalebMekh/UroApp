import { describe, expect, it } from 'vitest';
import { LAYER_OVERLAY, LAYER_SCREEN, pushBackHandler, topBackHandler } from './backButton';

describe('Android Back handler stack', () => {
  it('has nothing to run when nothing is registered (app goes to background)', () => {
    expect(topBackHandler()).toBeUndefined();
  });

  it('closes an overlay before the screen goes back, whatever the order', () => {
    const calls: string[] = [];
    const offOverlay = pushBackHandler(LAYER_OVERLAY, () => calls.push('overlay'));
    const offScreen = pushBackHandler(LAYER_SCREEN, () => calls.push('screen'));
    topBackHandler()?.();
    offOverlay();
    topBackHandler()?.();
    offScreen();
    expect(calls).toEqual(['overlay', 'screen']);
    expect(topBackHandler()).toBeUndefined();
  });

  it('runs the newest handler within a layer', () => {
    const calls: string[] = [];
    const a = pushBackHandler(LAYER_OVERLAY, () => calls.push('a'));
    const b = pushBackHandler(LAYER_OVERLAY, () => calls.push('b'));
    topBackHandler()?.();
    b();
    topBackHandler()?.();
    a();
    expect(calls).toEqual(['b', 'a']);
  });
});
