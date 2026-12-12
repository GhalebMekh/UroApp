/**
 * The resident's own list of consultants for the ward list (owner 2026-12-12).
 * The Attending field picks from this list instead of free text, so every
 * patient of one consultant carries the exact same name and the grouped list
 * and WhatsApp updates never split one consultant into "Dr." and "Dr.Ahmed".
 * Staff names only, never patient data; kept on this device.
 */
export const CONSULTANTS_KEY = 'uroapp.consultants.v1';
export const CONSULTANT_MAX = 40;

const tidy = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, CONSULTANT_MAX);
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function normalizeConsultants(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const v of raw) {
    if (typeof v !== 'string') continue;
    const name = tidy(v);
    if (name && !out.some((o) => same(o, name))) out.push(name);
  }
  return out.sort((a, b) => a.localeCompare(b));
}

/** Adds a name (ignoring case and extra spaces); returns the list and the name as stored. */
export function addConsultant(list: readonly string[], name: string): { list: string[]; name: string } {
  const clean = tidy(name);
  if (!clean) return { list: [...list], name: '' };
  const existing = list.find((o) => same(o, clean));
  if (existing) return { list: [...list], name: existing };
  return { list: normalizeConsultants([...list, clean]), name: clean };
}

export function removeConsultant(list: readonly string[], name: string): string[] {
  return list.filter((o) => !same(o, name));
}
