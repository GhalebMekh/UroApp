/**
 * Unit helpers for calculator inputs (owner feedback 2026-12-09: more unit
 * choices inside the existing tools). Lab-value factors live with their
 * calculators (renalFunction.ts, freeTestosterone.ts, adrenalWorkup.ts).
 */

/** Exact by definition: the international pound is 0.45359237 kg (NIST SP 811, Appendix B). */
export const KG_PER_LB = 0.45359237;
export type WeightUnit = 'kg' | 'lb';
/** Body weight in kg from what was typed; NaN for empty or invalid input. */
export const weightToKg = (text: string, unit: WeightUnit) => parseFloat(text) * (unit === 'lb' ? KG_PER_LB : 1);
