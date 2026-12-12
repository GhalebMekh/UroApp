/**
 * Plain-text ward updates for messaging the attending (owner, 2026-12-12):
 * latest SOAP note, last Foley and drain outputs and the latest labs, in
 * WhatsApp formatting (*bold*). Built on the device; the user chooses where
 * the share sheet sends it.
 */
import { COLOUR_LABELS, netOutput, type Catheter } from './catheter';
import { describeDrainEntry, drainName, type Drain } from './drains';

type LabKey = 'hb' | 'wbc' | 'plt' | 'cr' | 'egfr' | 'na' | 'k' | 'crp';

export interface MessagePatient {
  name: string;
  age: string;
  sex: string;
  location: string;
  reason: string;
  attending: string;
  labs: Record<LabKey | 'other', string>;
  catheter: Catheter;
  drains: Drain[];
  notes: { date: string; s: string; o: string; a: string; p: string }[];
}

export const MESSAGE_LABS: { key: LabKey; label: string }[] = [
  { key: 'hb', label: 'Hb' },
  { key: 'wbc', label: 'WBC' },
  { key: 'plt', label: 'Plt' },
  { key: 'cr', label: 'Cr' },
  { key: 'egfr', label: 'eGFR' },
  { key: 'na', label: 'Na' },
  { key: 'k', label: 'K' },
  { key: 'crp', label: 'CRP' },
];

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

function patientLines(p: MessagePatient, withAttending: boolean): string[] {
  const head = [
    `*${p.name.trim() || 'Unnamed'}*`,
    [p.age.trim() && `${p.age.trim()}y`, p.sex].filter(Boolean).join(' '),
    p.location.trim() && `Bed ${p.location.trim()}`,
  ]
    .filter(Boolean)
    .join(' · ');
  const out = [head];
  if (p.reason.trim()) out.push(`Dx: ${p.reason.trim()}`);
  if (withAttending && p.attending.trim()) out.push(`Attending: ${p.attending.trim()}`);

  const note = p.notes[0]; // newest first
  if (note && [note.s, note.o, note.a, note.p].some((v) => v.trim())) {
    out.push(`_SOAP ${when(note.date)}_`);
    for (const [k, v] of [
      ['S', note.s],
      ['O', note.o],
      ['A', note.a],
      ['P', note.p],
    ] as const) {
      if (v.trim()) out.push(`${k}: ${v.trim()}`);
    }
  }

  const outputs: string[] = [];
  const c = p.catheter;
  if (c.present && c.log[0]) {
    const e = c.log[0];
    const net = netOutput(e, c.cbi);
    const bits = [net !== null ? `${net} mL${c.cbi ? ' net (on CBI)' : ''}` : '', e.colour ? COLOUR_LABELS[e.colour] : '']
      .filter(Boolean)
      .join(', ');
    if (bits) outputs.push(`Foley: ${bits} (${when(e.datetime)})`);
  }
  for (const d of p.drains) {
    const e = d.log[0];
    if (!e) continue;
    const bits = describeDrainEntry(e);
    if (bits) outputs.push(`${drainName(d)}: ${bits} (${when(e.datetime)})`);
  }
  if (outputs.length) out.push('_Outputs_', ...outputs);

  const labs = MESSAGE_LABS.filter((l) => p.labs[l.key].trim()).map((l) => `${l.label} ${p.labs[l.key].trim()}`);
  if (p.labs.other.trim()) labs.push(p.labs.other.trim());
  if (labs.length) out.push('_Labs_', labs.join(' · '));
  return out;
}

export function patientMessage(p: MessagePatient): string {
  return patientLines(p, true).join('\n');
}

/** Every patient of one attending (or the whole list) in one message. */
export function groupMessage(title: string, patients: MessagePatient[], now = new Date()): string {
  const date = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const head = `*Ward update · ${title} · ${date}*\n${patients.length} patient${patients.length === 1 ? '' : 's'}`;
  return [head, ...patients.map((p) => patientLines(p, false).join('\n'))].join('\n\n');
}
