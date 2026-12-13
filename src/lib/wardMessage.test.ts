import { describe, expect, it } from 'vitest';
import { emptyCatheter } from './catheter';
import { drainName, normalizeDrains } from './drains';
import { groupMessage, patientMessage, type MessagePatient } from './wardMessage';
import { sign } from './wardSignature';

const labs = { hb: '11.2', wbc: '', plt: '', cr: '98', egfr: '', na: '', k: '', crp: '', other: 'urine culture pending' };

function pt(over: Partial<MessagePatient> = {}): MessagePatient {
  return {
    name: 'A.M.',
    age: '62',
    sex: 'male',
    location: 'W4-12',
    reason: 'L VUJ stone + fever',
    attending: 'Dr Hassan',
    labs,
    catheter: {
      ...emptyCatheter(),
      present: true,
      log: [{ id: 'u1', datetime: '2026-12-12T06:00:00.000Z', volume: '450', irrigation: '', colour: 'clear' }],
    },
    drains: [
      {
        id: 'd1',
        site: 'Pelvic',
        inserted: '2026-12-10',
        mode: 'suction',
        log: [{ id: 'e1', datetime: '2026-12-12T06:00:00.000Z', volume: '120', character: 'serous' }],
      },
    ],
    notes: [
      { date: '2026-12-12T08:00:00.000Z', s: 'No pain', o: 'Afebrile', a: 'Improving', p: 'URS tomorrow' },
      { date: '2026-12-11T08:00:00.000Z', s: 'OLD NOTE', o: '', a: '', p: '' },
    ],
    ...over,
  };
}

describe('patientMessage', () => {
  it('spaces the note, outputs and labs, with the plan last and no assessment', () => {
    const m = patientMessage(pt());
    expect(m).toContain('*A.M.* · 62y male · Bed W4-12');
    expect(m).toContain('Attending: Dr Hassan');
    // Spaced blocks; no assessment; outputs and labs above the plan.
    expect(m).toContain('Dx: L VUJ stone + fever\nAttending: Dr Hassan\n\nNo pain\n\nAfebrile\n\n_Outputs_\nFoley:');
    expect(m).not.toContain('Improving');
    expect(m.indexOf('_Labs_')).toBeLessThan(m.indexOf('_Plan_\nURS tomorrow'));
    expect(m.indexOf('_Outputs_')).toBeLessThan(m.indexOf('_Plan_'));
    expect(m).not.toMatch(/SOAP|^[SOAP]: /m);
    expect(m).not.toContain('OLD NOTE');
    expect(m).toContain('Foley: 450 mL, Clear');
    expect(m).toContain('Pelvic drain, suction: 120 mL, Serous');
    expect(m).toContain('Hb 11.2 · Cr 98 · urine culture pending');
  });

  it('leaves out empty sections', () => {
    const m = patientMessage(pt({ notes: [], drains: [], catheter: emptyCatheter(), labs: { ...labs, hb: '', cr: '', other: '' } }));
    expect(m).not.toMatch(/SOAP|Outputs|Labs|Plan/);
  });
});

describe('groupMessage', () => {
  it('names the attending once and lists each patient', () => {
    const m = groupMessage('Dr Hassan', [pt(), pt({ name: 'B.K.' })], new Date('2026-12-12T09:00:00Z'));
    expect(m.startsWith('*Ward update · Dr Hassan · 12 Dec*\n2 patients')).toBe(true);
    expect(m).not.toContain('Attending:');
    expect(m).toContain('*B.K.*');
    expect(m.split('\n\n------------\n\n')).toHaveLength(2);
  });
});

describe('signature', () => {
  it('sits on its own line at the end, only when on', () => {
    const m = patientMessage(pt());
    expect(sign(m, true)).toBe(`${m}\n\n_Sent with UroApp_`);
    expect(sign(m, false)).toBe(m);
  });
});

describe('drains', () => {
  it('reads old patients without drains and drops unknown values', () => {
    expect(normalizeDrains(undefined)).toEqual([]);
    const d = normalizeDrains([{ id: 'x', site: 'L perinephric', mode: 'weird', log: [{ id: 'e', character: 'odd', volume: '5' }] }])[0]!;
    expect(d.mode).toBe('');
    expect(d.log[0]?.character).toBe('');
    expect(drainName(d)).toBe('L perinephric drain');
  });
});
