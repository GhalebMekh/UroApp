/**
 * Common medical conditions for the ward list's past medical history picker
 * (owner 2026-12-12: "a menu with selection of medical disease instead of
 * typing"). Names only, no clinical values, so nothing here needs a citation.
 * Grouped so the list scrolls in a sensible order.
 */
export interface ConditionGroup {
  title: string;
  items: string[];
}

export const CONDITION_GROUPS: ConditionGroup[] = [
  {
    title: 'Cardiovascular and metabolic',
    items: [
      'DM type 2',
      'DM type 1',
      'HTN',
      'Dyslipidaemia',
      'IHD',
      'Heart failure',
      'AF',
      'Valve disease',
      'Peripheral vascular disease',
      'Obesity',
    ],
  },
  {
    title: 'Kidney and urology',
    items: [
      'CKD',
      'ESRD on haemodialysis',
      'ESRD on peritoneal dialysis',
      'Kidney transplant',
      'Kidney stones',
      'BPH',
      'Recurrent UTI',
      'Neurogenic bladder',
      'Prostate cancer',
      'Bladder cancer',
      'Kidney cancer',
    ],
  },
  {
    title: 'Respiratory',
    items: ['Asthma', 'COPD', 'OSA', 'Interstitial lung disease'],
  },
  {
    title: 'Neurological',
    items: ['Stroke', 'Epilepsy', 'Dementia', "Parkinson's disease", 'Multiple sclerosis', 'Spinal cord injury'],
  },
  {
    title: 'Blood and clotting',
    items: ['Anaemia', 'Sickle cell disease', 'Thalassaemia', 'G6PD deficiency', 'DVT / PE', 'Bleeding disorder'],
  },
  {
    title: 'Endocrine',
    items: ['Hypothyroidism', 'Hyperthyroidism', 'Adrenal insufficiency', 'Hyperparathyroidism'],
  },
  {
    title: 'Liver and gut',
    items: ['Liver cirrhosis', 'Hepatitis B', 'Hepatitis C', 'Fatty liver', 'Inflammatory bowel disease'],
  },
  {
    title: 'Other',
    items: ['HIV', 'Rheumatoid arthritis', 'SLE', 'Gout', 'Depression', 'Other cancer'],
  },
];

/** The comma-separated entries of a history field, trimmed. */
export function splitConditions(text: string): string[] {
  return text
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function hasCondition(text: string, name: string): boolean {
  return splitConditions(text).some((s) => same(s, name));
}

/** Adds or removes one condition, keeping whatever else was typed. */
export function toggleCondition(text: string, name: string): string {
  const list = splitConditions(text);
  const next = list.some((s) => same(s, name)) ? list.filter((s) => !same(s, name)) : [...list, name];
  return next.join(', ');
}
