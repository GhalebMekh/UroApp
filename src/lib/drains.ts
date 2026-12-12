/**
 * Surgical drains on the ward list (owner, 2026-12-12): several per patient,
 * each with its mode (neutral / suction) and a dated log of output and
 * character, newest first, like the catheter log. Descriptive only: no
 * thresholds or advice, so nothing here needs a citation.
 */

export type DrainMode = 'neutral' | 'suction' | '';
export type DrainCharacter =
  | 'serous'
  | 'serosanguineous'
  | 'haemoserous'
  | 'frank'
  | 'purulent'
  | 'urine'
  | 'chylous'
  | '';

export interface DrainEntry {
  id: string;
  datetime: string; // ISO
  volume: string; // mL as typed
  character: DrainCharacter;
}

export interface Drain {
  id: string;
  /** Where it sits, e.g. "pelvic", "L perinephric". */
  site: string;
  inserted: string; // YYYY-MM-DD
  mode: DrainMode;
  log: DrainEntry[];
}

export const MODE_LABELS: Record<Exclude<DrainMode, ''>, string> = {
  neutral: 'Neutral',
  suction: 'Suction',
};

export const CHARACTER_LABELS: Record<Exclude<DrainCharacter, ''>, string> = {
  serous: 'Serous',
  serosanguineous: 'Serosanguineous',
  haemoserous: 'Haemoserous',
  frank: 'Frank blood',
  purulent: 'Purulent',
  urine: 'Urine-like',
  chylous: 'Chylous (milky)',
};

const MODES = Object.keys(MODE_LABELS) as Exclude<DrainMode, ''>[];
const CHARACTERS = Object.keys(CHARACTER_LABELS) as Exclude<DrainCharacter, ''>[];

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

export function emptyDrain(): Drain {
  return { id: crypto.randomUUID(), site: '', inserted: '', mode: '', log: [] };
}

/** Patients saved before drains existed have no `drains` key. */
export function normalizeDrains(raw: unknown): Drain[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((d): d is Record<string, unknown> => !!d && typeof d === 'object')
    .map((d) => ({
      id: str(d.id) || crypto.randomUUID(),
      site: str(d.site),
      inserted: str(d.inserted),
      mode: MODES.includes(d.mode as never) ? (d.mode as DrainMode) : '',
      log: (Array.isArray(d.log) ? (d.log as Record<string, unknown>[]) : [])
        .filter((e) => !!e && typeof e === 'object')
        .map((e) => ({
          id: str(e.id) || crypto.randomUUID(),
          datetime: str(e.datetime) || new Date().toISOString(),
          volume: str(e.volume),
          character: CHARACTERS.includes(e.character as never) ? (e.character as DrainCharacter) : '',
        })),
    }));
}

/** "Pelvic drain, suction" — the name used in lists, handover and messages. */
export function drainName(d: Drain): string {
  const site = d.site.trim();
  return [site ? `${site} drain` : 'Drain', d.mode ? MODE_LABELS[d.mode].toLowerCase() : ''].filter(Boolean).join(', ');
}

/** "120 mL, Serous" for one reading; '' when it holds nothing. */
export function describeDrainEntry(e: DrainEntry): string {
  return [e.volume.trim() && `${e.volume.trim()} mL`, e.character && CHARACTER_LABELS[e.character]]
    .filter(Boolean)
    .join(', ');
}
