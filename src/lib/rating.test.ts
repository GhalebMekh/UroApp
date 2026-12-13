import { describe, expect, it } from 'vitest';
import { MIN_DAYS, countDay, normalizeRating, shouldAsk } from './rating';

const DAY = 86_400_000;
const NOW = Date.parse('2026-12-13T09:00:00Z');
const ready = { days: MIN_DAYS, lastDay: '2026-12-13', askedAt: 0 };

describe('rating prompt', () => {
  it('counts each day once and starts from any stored value', () => {
    let s = normalizeRating('junk');
    s = countDay(s, '2026-12-12');
    expect(countDay(s, '2026-12-12')).toBe(s);
    s = countDay(s, '2026-12-13');
    expect(s.days).toBe(2);
  });

  it('waits for enough days of use', () => {
    expect(shouldAsk({ ...ready, days: MIN_DAYS - 1 }, 'calculator', NOW)).toBe(false);
    expect(shouldAsk(ready, 'calculator', NOW)).toBe(true);
  });

  it('never asks at launch, or after on-call, the ward list or patient tools', () => {
    for (const from of [null, 'residency', 'mdt', 'pediatricTool', 'more', 'plans'] as const) {
      expect(shouldAsk(ready, from, NOW), String(from)).toBe(false);
    }
  });

  it('leaves at least 120 days between requests', () => {
    expect(shouldAsk({ ...ready, askedAt: NOW - 119 * DAY }, 'guidelines', NOW)).toBe(false);
    expect(shouldAsk({ ...ready, askedAt: NOW - 120 * DAY }, 'guidelines', NOW)).toBe(true);
  });
});
