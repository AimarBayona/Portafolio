import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ENVIRONMENTS, TEAMS, type Release, type Team } from './data/release.model';
import { ReleaseStore } from './data/release.store';
import { atLeastOneTeam, productionSignOffValidator, semverValidator } from './data/release.validators';

/** Formulario reactivo tipado con validadores de campo, de grupo y regla de negocio cruzada. */
@Component({
  selector: 'app-release-form',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="d-grid gap-3">
      <div class="row g-3">
        <div class="col-sm-6">
          <label class="form-label" for="rf-service">Servicio</label>
          <input id="rf-service" class="form-control" formControlName="service" autocomplete="off"
            [class.is-invalid]="invalid('service')" aria-describedby="rf-service-err" />
          <div id="rf-service-err" class="invalid-feedback">Usa minúsculas, números y guiones (3–40).</div>
        </div>
        <div class="col-sm-6">
          <label class="form-label" for="rf-version">Versión (SemVer)</label>
          <input id="rf-version" class="form-control font-monospace" formControlName="version" placeholder="1.4.0"
            [class.is-invalid]="invalid('version')" aria-describedby="rf-version-err" />
          <div id="rf-version-err" class="invalid-feedback">Formato MAJOR.MINOR.PATCH, por ejemplo 2.1.0.</div>
        </div>
        <div class="col-sm-6">
          <label class="form-label" for="rf-env">Entorno</label>
          <select id="rf-env" class="form-select" formControlName="environment">
            @for (env of environments; track env) { <option [value]="env">{{ env }}</option> }
          </select>
        </div>
        <fieldset class="col-sm-6" formGroupName="teams">
          <legend class="form-label fs-6 mb-2">Equipos involucrados</legend>
          <div class="d-flex flex-wrap gap-3">
            @for (team of teams; track team) {
              <div class="form-check">
                <input class="form-check-input" type="checkbox" [id]="'rf-team-' + team" [formControlName]="team" />
                <label class="form-check-label" [for]="'rf-team-' + team">{{ team }}</label>
              </div>
            }
          </div>
        </fieldset>
      </div>

      <div aria-live="polite">
        @if (form.touched && form.hasError('productionSignOff')) {
          <p class="alert alert-warning py-2 mb-0 small">
            Un release a producción requiere: {{ form.getError('productionSignOff').missing.join(' y ') }}.
          </p>
        }
        @if (form.touched && form.controls.teams.hasError('noTeams')) {
          <p class="alert alert-warning py-2 mb-0 small">Selecciona al menos un equipo.</p>
        }
        @if (duplicate()) {
          <p class="alert alert-danger py-2 mb-0 small">Ya existe ese servicio con esa versión.</p>
        }
        @if (created(); as c) {
          <p class="alert alert-success py-2 mb-0 small">Registrado {{ c.service }}&#64;{{ c.version }} en {{ c.environment }}.</p>
        }
      </div>

      <div class="d-flex flex-wrap gap-2">
        <button type="submit" class="btn btn-primary rounded-pill px-4">Registrar release</button>
        <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="reset()">Limpiar</button>
      </div>
    </form>
  `,
})
export class ReleaseFormComponent {
  private readonly store = inject(ReleaseStore);
  readonly submitted = output<Release>();

  readonly environments = ENVIRONMENTS;
  readonly teams = TEAMS;
  readonly created = signal<Release | null>(null);
  readonly duplicate = signal(false);

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      service: ['', [Validators.required, Validators.pattern(/^[a-z0-9-]{3,40}$/)]],
      version: ['', [Validators.required, semverValidator]],
      environment: ['qa' as Release['environment']],
      teams: inject(FormBuilder).nonNullable.group(
        Object.fromEntries(TEAMS.map((t) => [t, t === 'Frontend'])) as Record<Team, boolean>,
        { validators: atLeastOneTeam },
      ),
    },
    { validators: productionSignOffValidator },
  );

  invalid(name: 'service' | 'version'): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }

  submit(): void {
    this.form.markAllAsTouched();
    this.created.set(null);
    if (this.form.invalid) return;
    const { service, version, environment, teams } = this.form.getRawValue();
    this.duplicate.set(this.store.isDuplicate(service, version));
    if (this.duplicate()) return;
    const release = this.store.add({
      service,
      version,
      environment,
      status: 'planned',
      teams: TEAMS.filter((t) => teams[t]),
    });
    this.created.set(release);
    this.submitted.emit(release);
    this.form.reset();
  }

  reset(): void {
    this.form.reset();
    this.created.set(null);
    this.duplicate.set(false);
  }
}
