import { ChangeDetectionStrategy, Component, PLATFORM_ID, inject, input } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { HostBridge } from '../../core/host-bridge.service';
import { RequestLogStore } from '../../core/http/request-log.store';
import { CaseStudyComponent } from '../../shared/ui/case-study.component';
import { STATUS_BADGE, STATUS_LABEL, STATUSES, type Environment, type Release } from './data/release.model';
import { ReleaseStore } from './data/release.store';
import { FeatureFlags } from './feature-flags';
import { ReleaseFormComponent } from './release-form.component';

@Component({
  selector: 'app-release-board',
  imports: [ReactiveFormsModule, RouterLink, CaseStudyComponent, ReleaseFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './release-board.page.html',
})
export class ReleaseBoardPage {
  protected readonly store = inject(ReleaseStore);
  protected readonly requests = inject(RequestLogStore);
  protected readonly flags = inject(FeatureFlags);
  private readonly host = inject(HostBridge);

  /** Query param enlazado como input (withComponentInputBinding). */
  readonly locked = input<string>();

  protected readonly statuses = STATUSES;
  protected readonly statusLabel = STATUS_LABEL;
  protected readonly statusBadge = STATUS_BADGE;
  protected readonly search = new FormControl('', { nonNullable: true });

  constructor() {
    // RxJS para el flujo temporal (debounce) y signals para el estado derivado.
    this.search.valueChanges
      .pipe(map((v) => v.trim().toLowerCase()), debounceTime(250), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((q) => this.store.query.set(q));

    // Los datos sólo se piden en el navegador: el prerender muestra el estado de carga.
    if (isPlatformBrowser(inject(PLATFORM_ID)) && this.store.state() === 'idle') this.store.load();
  }

  protected setEnvironment(env: Environment | 'all'): void {
    this.store.environment.set(env);
    this.host.reportInteraction('filter-environment', env);
  }

  protected toggleAdmin(): void {
    this.flags.toggleReleaseAdmin();
    this.host.reportInteraction('feature-flag', `releaseAdmin=${this.flags.releaseAdmin()}`);
  }

  protected onCreated(release: Release): void {
    this.host.reportInteraction('release-created', `${release.service}@${release.version}`);
  }

  protected readonly formCode = `readonly form = fb.nonNullable.group(
  {
    service: ['', [Validators.required, Validators.pattern(/^[a-z0-9-]{3,40}$/)]],
    version: ['', [Validators.required, semverValidator]],
    environment: ['qa'],
    teams: fb.nonNullable.group({ Frontend: true, Backend: false, QA: false, DevOps: false },
                                { validators: atLeastOneTeam }),
  },
  { validators: productionSignOffValidator },   // regla cruzada: prod ⇒ QA + DevOps
);`;

  protected readonly storeCode = `// Store con signals: estado privado, derivaciones con computed
private readonly releases = signal<Release[]>([]);
readonly query = signal('');
readonly filtered = computed(() => this.releases().filter(matches(this.query(), this.environment())));

// RxJS para el tiempo; signals para el estado
search.valueChanges.pipe(map(normalize), debounceTime(250), distinctUntilChanged(), takeUntilDestroyed())
  .subscribe((q) => store.query.set(q));

// Interceptor funcional: cabecera transversal + métricas
export const requestLogInterceptor: HttpInterceptorFn = (req, next) =>
  next(req.clone({ setHeaders: { 'X-Portfolio-Frame': 'angular' } })).pipe(finalize(record));`;

  protected readonly guardCode = `export const releaseAdminGuard: CanMatchFn = () =>
  inject(FeatureFlags).releaseAdmin() ||
  inject(Router).createUrlTree(['/cases'], { queryParams: { locked: 'admin' } });

// releases.routes.ts
{ path: 'admin', canMatch: [releaseAdminGuard], loadComponent: () => import('./release-admin.page') }`;
}
