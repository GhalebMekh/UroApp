import { describe, expect, it } from 'vitest';
import { CONDITION_GROUPS, hasCondition, splitConditions, toggleCondition } from './conditions';

describe('conditions picker', () => {
  it('adds and removes a condition without touching typed text', () => {
    const a = toggleCondition('on warfarin for AF', 'HTN');
    expect(a).toBe('on warfarin for AF, HTN');
    expect(hasCondition(a, 'htn')).toBe(true);
    expect(toggleCondition(a, 'HTN')).toBe('on warfarin for AF');
  });

  it('reads commas, semicolons and new lines', () => {
    expect(splitConditions('DM type 2; HTN\nCKD,  ')).toEqual(['DM type 2', 'HTN', 'CKD']);
  });

  it('has no duplicate names', () => {
    const all = CONDITION_GROUPS.flatMap((g) => g.items.map((i) => i.toLowerCase()));
    expect(new Set(all).size).toBe(all.length);
  });
});
