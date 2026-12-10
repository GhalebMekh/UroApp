import type { ComponentType } from 'react';
import type { ScreenLink } from '@/navigation';
import type { GatedFeature } from '@/lib/featureTiers';
import {
  AcademicIcon,
  CalculatorIcon,
  CalendarIcon,
  ClockIcon,
  ConsentIcon,
  DrugIcon,
  GuidelineIcon,
  ImagingIcon,
  InpatientIcon,
  OnCallIcon,
  PersonIcon,
  ScalpelIcon,
  StagingIcon,
  StentIcon,
  ChecklistIcon,
  TrainingIcon,
} from '@/components/icons';

export interface Tile {
  id: string;
  label: string;
  /** One short line under the label on the Home tile. */
  note: string;
  Icon: ComponentType<{ className?: string }>;
  link: ScreenLink;
  /** Set for paid workspaces, so the tile can show its tier while locked. */
  feature?: GatedFeature;
}

/** Every workspace that can be pinned to Home; the first six are the default. */
export const TILES: Tile[] = [
  { id: 'calculators', label: 'Calculators', note: 'Scores and nomograms', Icon: CalculatorIcon, link: { screen: 'calculators' } },
  { id: 'guidelines', label: 'Guidelines', note: 'AUA and EAU', Icon: GuidelineIcon, link: { screen: 'guidelines' } },
  { id: 'procedures', label: 'Procedures', note: 'Steps and pearls', Icon: ScalpelIcon, link: { residency: { section: 'or', orTab: 'procedures' } } },
  { id: 'consent', label: 'Consent', note: 'Risks to discuss', Icon: ConsentIcon, link: { residency: { section: 'or', orTab: 'consent' } }, feature: 'consent' },
  { id: 'imaging', label: 'Imaging', note: 'PI-RADS, Bosniak', Icon: ImagingIcon, link: { screen: 'imaging' } },
  { id: 'drugs', label: 'Drugs', note: 'Interactions', Icon: DrugIcon, link: { screen: 'drugs' } },
  { id: 'followup', label: 'Follow-up', note: 'Surveillance', Icon: CalendarIcon, link: { screen: 'surveillance' }, feature: 'surveillance' },
  { id: 'rehearsal', label: 'OR training', note: 'Rehearsal, scenarios', Icon: TrainingIcon, link: { screen: 'rehearsal' }, feature: 'rehearsal' },
  { id: 'ward', label: 'Ward list', note: 'Your patients', Icon: InpatientIcon, link: { residency: { section: 'inpatient' } }, feature: 'inpatient' },
  { id: 'oncall', label: 'On-call', note: 'First 30 minutes', Icon: OnCallIcon, link: { residency: { section: 'oncall' } } },
  { id: 'logbook', label: 'Logbook', note: 'Your cases', Icon: ClockIcon, link: { residency: { section: 'or', orTab: 'logbook' } }, feature: 'logbook' },
  { id: 'stents', label: 'Stents', note: 'Removal dates', Icon: StentIcon, link: { residency: { section: 'or', orTab: 'stents' } }, feature: 'stents' },
  { id: 'preop', label: 'Pre-op', note: 'Checklists', Icon: ChecklistIcon, link: { residency: { section: 'or', orTab: 'preop' } }, feature: 'preop' },
  { id: 'mdt', label: 'MDT', note: 'Case sheets', Icon: StagingIcon, link: { screen: 'mdt' }, feature: 'mdt' },
  { id: 'cme', label: 'CME', note: 'Hours and cycle', Icon: AcademicIcon, link: { screen: 'cme' }, feature: 'cme' },
  { id: 'conferences', label: 'Conferences', note: 'Dates and workshops', Icon: CalendarIcon, link: { screen: 'conferences' } },
  { id: 'articles', label: 'Articles', note: 'Weekly reads', Icon: GuidelineIcon, link: { screen: 'articles' }, feature: 'articles' },
  { id: 'pediatrics', label: 'Pediatrics', note: 'Dosing and tools', Icon: PersonIcon, link: { screen: 'pediatrics' } },
];

export const DEFAULT_QUICK = TILES.slice(0, 6).map((t) => t.id);
export const TILE_IDS: ReadonlySet<string> = new Set(TILES.map((t) => t.id));
export const tileById = (id: string) => TILES.find((t) => t.id === id);
