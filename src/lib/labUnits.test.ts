import { describe, expect, it } from 'vitest';
import { weightToKg } from './labUnits';

describe('body weight', () => {
  it('converts pounds exactly', () => {
    expect(weightToKg('100', 'lb')).toBeCloseTo(45.359237, 9);
    expect(weightToKg('70', 'kg')).toBe(70);
    expect(Number.isNaN(weightToKg('', 'kg'))).toBe(true);
  });
});
