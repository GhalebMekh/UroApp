/**
 * Which features need which subscription tier — the single source of truth.
 *
 * Owner's split (2026-10): everything a clinician needs at the bedside or on
 * call stays FREE (calculators, on-call, imaging, guidelines, drugs,
 * paediatrics, instruments). Pro = the resident's daily workflow plus
 * continually updated content; Elite = consultant tools. Apple 3.1.2(a):
 * a subscription must "provide ongoing value", hence weekly reads in Pro.
 *
 * ENFORCEMENT: gating only bites when VITE_PAYWALL=on. Until RevenueCat can
 * actually sell the subscription, locking these screens would leave users
 * (and App Review) facing paid features with no way to buy them. Turning
 * the flag on never GRANTS access — the tier itself still comes only from
 * the entitlement (CLAUDE.md: RevenueCat, never a local flag).
 */
import { Capacitor } from '@capacitor/core';
import type { Tier } from './entitlements';

export type GatedFeature =
  | 'inpatient'
  | 'logbook'
  | 'stents'
  | 'preop'
  | 'consent'
  | 'surveillance'
  | 'rehearsal'
  | 'scenarios'
  | 'articles'
  | 'trials'
  | 'models3d'
  | 'mdt'
  | 'cme'
  | 'audit';

export const FEATURE_TIER: Record<GatedFeature, Exclude<Tier, 'resident'>> = {
  inpatient: 'pro',
  logbook: 'pro',
  stents: 'pro',
  preop: 'pro',
  consent: 'pro',
  surveillance: 'pro',
  rehearsal: 'pro',
  scenarios: 'pro',
  articles: 'pro',
  trials: 'pro',
  models3d: 'pro',
  mdt: 'elite',
  cme: 'elite',
  audit: 'elite',
};

export const FEATURE_LABEL: Record<GatedFeature, string> = {
  inpatient: 'The inpatient tracker',
  logbook: 'The operative logbook',
  stents: 'The stent register',
  preop: 'Pre-op checklists',
  consent: 'The bilingual consent generator',
  surveillance: 'Surveillance schedules',
  rehearsal: 'Operative rehearsal',
  scenarios: 'Intra-op scenarios',
  articles: 'Weekly reads',
  trials: 'The landmark trials digest',
  models3d: '3D instrument models',
  mdt: 'MDT case sheets',
  cme: 'The CME / CPD tracker',
  audit: 'Your surgical audit',
};

/** "The inpatient tracker" → "Inpatient tracker", for the plan cards' lists. */
export function featureName(feature: GatedFeature): string {
  const s = FEATURE_LABEL[feature].replace(/^(The|Your) /, '');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Bought features in display order, per tier. */
export function featuresOf(tier: Exclude<Tier, 'resident'>): GatedFeature[] {
  return (Object.keys(FEATURE_TIER) as GatedFeature[]).filter((f) => FEATURE_TIER[f] === tier);
}

/**
 * Also needs the RevenueCat key: a build with the flag but no key would lock
 * paid features with nothing to buy. Off on Android until Google Play billing
 * is set up (purchases.ts only talks to the App Store), for the same reason.
 */
export const PAYWALL_ENABLED =
  import.meta.env.VITE_PAYWALL === 'on' &&
  Boolean(import.meta.env.VITE_REVENUECAT_IOS_KEY?.trim()) &&
  Capacitor.getPlatform() !== 'android';
