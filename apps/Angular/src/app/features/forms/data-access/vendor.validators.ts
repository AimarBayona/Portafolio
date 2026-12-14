import { FormArray, FormGroup, type AbstractControl, type AsyncValidatorFn, type ValidationErrors, type ValidatorFn } from '@angular/forms';
import { map, timer } from 'rxjs';

/** Validador de grupo (cross-field): la fecha de inicio no puede ser posterior a la de fin. */
export function dateRangeValidator(startKey: string, endKey: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const start = group.get(startKey)?.value as string | undefined;
    const end = group.get(endKey)?.value as string | undefined;
    return start && end && start > end ? { dateRange: { start, end } } : null;
  };
}

type ContactValue = { email?: string; role?: string };

/** Validador de FormArray: exactamente un contacto principal. */
export const exactlyOnePrimary: ValidatorFn = (array) => {
  const rows = (array.value ?? []) as ContactValue[];
  const count = rows.filter((r) => r.role === 'primary').length;
  return count === 1 ? null : { primaryContact: { count } };
};

/** Validador de FormArray: emails únicos sin distinguir mayúsculas. */
export const uniqueEmails: ValidatorFn = (array) => {
  const seen = new Set<string>();
  for (const row of (array.value ?? []) as ContactValue[]) {
    const email = row.email?.trim().toLowerCase();
    if (!email) continue;
    if (seen.has(email)) return { duplicateEmail: { email } };
    seen.add(email);
  }
  return null;
};

/**
 * Validador asíncrono SIMULADO: tras `delayMs` responde que los identificadores que terminan
 * en «000» ya están registrados. Angular cancela la comprobación anterior si el valor cambia.
 */
export function taxIdAvailableValidator(delayMs = 600): AsyncValidatorFn {
  return (control) =>
    timer(delayMs).pipe(map(() => (/000$/.test(String(control.value ?? '')) ? { taxIdTaken: true } : null)));
}

/** Mensaje legible para el primer error de un control. */
export function describeErrors(errors: ValidationErrors | null, patternMessage = 'Formato no válido.'): string | null {
  if (!errors) return null;
  if (errors['required']) return 'Campo obligatorio.';
  if (errors['minlength']) return `Mínimo ${(errors['minlength'] as { requiredLength: number }).requiredLength} caracteres.`;
  if (errors['email']) return 'Introduce un email válido.';
  if (errors['pattern']) return patternMessage;
  if (errors['taxIdTaken']) return 'Ese identificador ya está registrado (comprobación simulada).';
  return 'Valor no válido.';
}

export type ErrorEntry = { path: string; keys: string[] };

/** Recorre el árbol de controles y lista los errores por ruta (para el inspector). */
export function collectErrors(control: AbstractControl, path = 'form'): ErrorEntry[] {
  const own = control.errors ? [{ path, keys: Object.keys(control.errors) }] : [];
  if (control instanceof FormGroup) {
    return [...own, ...Object.entries(control.controls).flatMap(([key, child]) => collectErrors(child as AbstractControl, `${path}.${key}`))];
  }
  if (control instanceof FormArray) {
    return [...own, ...control.controls.flatMap((child, i) => collectErrors(child as AbstractControl, `${path}[${i}]`))];
  }
  return own;
}
