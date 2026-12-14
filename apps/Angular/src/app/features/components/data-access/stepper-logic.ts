export type StepResult = { value: number; limit: 'min' | 'max' | null };

/** Aplica un paso respetando [min, max]; informa del límite alcanzado en lugar de rebasarlo. */
export function applyStep(value: number, delta: number, min: number, max: number): StepResult {
  const next = Math.min(max, Math.max(min, value + delta));
  if (next === value && delta !== 0) return { value, limit: delta < 0 ? 'min' : 'max' };
  return { value: next, limit: null };
}
