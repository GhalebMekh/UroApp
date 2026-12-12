/**
 * Plain-text ward updates for messaging the attending (owner, 2026-12-12):
 * latest note (no assessment), last Foley and drain outputs and the latest labs, in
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

/**
 * One patient as blocks separated by a blank line (owner 2026-12-12: "very
 * crowded, make a bit of space"): who and why, the subjective and objective
 * paragraphs, outputs, labs, then the plan last. The assessment is left out
 * and outputs sit above the plan, as the owner asked.
 */
function patientBlocks(p: MessagePatient, withAttending: boolean): string[] {
  const head = [
    `*${p.name.trim() || 'Unnamed'}*`,
    [p.age.trim() && `${p.age.trim()}y`, p.sex].filter(Boolean).join(' '),
    p.location.trim() && `Bed ${p.location.trim()}`,
  ]
    .filter(Boolean)
    .join(' · ');
  const who = [head];
  if (p.reason.trim()) who.push(`Dx: ${p.reason.trim()}`);
  if (withAttending && p.attending.trim()) who.push(`Attending: ${p.attending.trim()}`);
  const blocks = [who.join('\n')];

  const note = p.notes[0]; // newest first
  if (note?.s.trim()) blocks.push(note.s.trim());
  if (note?.o.trim()) blocks.push(note.o.trim());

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
  if (outputs.length) blocks.push(['_Outputs_', ...outputs].join('\n'));

  const labs = MESSAGE_LABS.filter((l) => p.labs[l.key].trim()).map((l) => `${l.label} ${p.labs[l.key].trim()}`);
  if (p.labs.other.trim()) labs.push(p.labs.other.trim());
  if (labs.length) blocks.push(`_Labs_\n${labs.join(' · ')}`);

  if (note?.p.trim()) blocks.push(`_Plan_\n${note.p.trim()}`);
  return blocks;
}

/** Drawn between patients in a group update (owner 2026-12-12). */
export const PATIENT_DIVIDER = '------------';

export function patientMessage(p: MessagePatient): string {
  return patientBlocks(p, true).join('\n\n');
}

/** Every patient of one attending (or the whole list) in one message. */
export function groupMessage(title: string, patients: MessagePatient[], now = new Date()): string {
  const date = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const head = `*Ward update · ${title} · ${date}*\n${patients.length} patient${patients.length === 1 ? '' : 's'}`;
  return `${head}\n\n${patients.map((p) => patientBlocks(p, false).join('\n\n')).join(`\n\n${PATIENT_DIVIDER}\n\n`)}`;
}
