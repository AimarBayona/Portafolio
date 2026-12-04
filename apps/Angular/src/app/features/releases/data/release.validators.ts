import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import type { Team } from './release.model';

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/;

/** Versión semántica válida (MAJOR.MINOR.PATCH[-pre]). */
export const semverValidator: ValidatorFn = (control) =>
  !control.value || SEMVER.test(String(control.value)) ? null : { semver: true };

/**
 * Regla de negocio de grupo (cross-field): un release a producción exige
 * la participación de QA y DevOps.
 */
export const productionSignOffValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const environment = group.get('environment')?.value as string | undefined;
  const teams = (group.get('teams')?.value ?? {}) as Partial<Record<Team, boolean>>;
  if (environment !== 'prod') return null;
  const missing = (['QA', 'DevOps'] as const).filter((t) => !teams[t]);
  return missing.length ? { productionSignOff: { missing } } : null;
};

/** Al menos un equipo seleccionado en un grupo de checkboxes. */
export const atLeastOneTeam: ValidatorFn = (group) =>
  Object.values((group.value ?? {}) as Record<string, boolean>).some(Boolean) ? null : { noTeams: true };
