import { describe, expect, it } from 'vitest';
import { addConsultant, normalizeConsultants, removeConsultant } from './consultants';

describe('consultant list', () => {
  it('keeps one spelling per consultant, sorted', () => {
    expect(normalizeConsultants(['Dr Saleh', ' dr  saleh ', 'Dr Ahmed', 3, ''])).toEqual(['Dr Ahmed', 'Dr Saleh']);
  });

  it('adding an existing name returns the stored spelling', () => {
    const r = addConsultant(['Dr Ahmed'], ' dr ahmed');
    expect(r).toEqual({ list: ['Dr Ahmed'], name: 'Dr Ahmed' });
    expect(addConsultant(r.list, 'Dr Hassan').list).toEqual(['Dr Ahmed', 'Dr Hassan']);
    expect(addConsultant(r.list, '   ').name).toBe('');
  });

  it('removes a name', () => {
    expect(removeConsultant(['Dr Ahmed', 'Dr Hassan'], 'dr ahmed')).toEqual(['Dr Hassan']);
  });
});
