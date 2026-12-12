/**
 * Referral (consult) cases seen by urology for another team (owner,
 * 2026-12-12). Own list beside the ward patients, printed as its own section
 * of the handover, synced with the ward list when ward sync is on (encrypted).
 * De-identified like the ward list: initials and bed only.
 */

export const REFERRALS_KEY = 'uroapp.referrals.v1';

export interface Referral {
  id: string;
  initials: string;
  /** Room number or ER bed. */
  location: string;
  fromSpecialty: string;
  reason: string;
  background: string;
  impression: string;
  plan: string;
  created: string; // ISO
  closed: boolean;
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

export function emptyReferral(): Referral {
  return {
    id: crypto.randomUUID(),
    initials: '',
    location: '',
    fromSpecialty: '',
    reason: '',
    background: '',
    impression: '',
    plan: '',
    created: new Date().toISOString(),
    closed: false,
  };
}

export function normalizeReferrals(raw: unknown): Referral[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object')
    .map((r) => ({
      id: str(r.id) || crypto.randomUUID(),
      initials: str(r.initials),
      location: str(r.location),
      fromSpecialty: str(r.fromSpecialty),
      reason: str(r.reason),
      background: str(r.background),
      impression: str(r.impression),
      plan: str(r.plan),
      created: str(r.created) || new Date().toISOString(),
      closed: r.closed === true,
    }));
}

/** The labelled fields in the order the handover and the form use. */
export const REFERRAL_FIELDS: { key: 'reason' | 'background' | 'impression' | 'plan'; label: string }[] = [
  { key: 'reason', label: 'Reason for consultation' },
  { key: 'background', label: 'Background' },
  { key: 'impression', label: 'Impression' },
  { key: 'plan', label: 'Urology plan' },
];

/** "A.M. · ER bed 4 · from Internal Medicine" */
export function referralHead(r: Referral): string {
  return [r.initials.trim() || 'Unnamed', r.location.trim(), r.fromSpecialty.trim() && `from ${r.fromSpecialty.trim()}`]
    .filter(Boolean)
    .join(' · ');
}
