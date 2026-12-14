import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, ErrorHandler, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { combineLatest, map, shareReplay, take, tap } from 'rxjs';
import { HostBridge } from '../../core/host-bridge.service';
import { LabSectionComponent, type LabExplanation } from '../../shared/ui/lab-section.component';
import { DASHBOARD_EXCERPTS } from './dashboard.excerpts';
import {
  BUFFER_SIZE,
  DEPLOY_STATUSES,
  SERVICES,
  deployStream,
  summarize,
  type DashboardFilters,
  type DeployStatus,
  type Service,
  type ServiceRow,
} from './data-access/deploy-metrics';

const EXPLANATION: LabExplanation = {
  problem:
    'Un panel que combina un flujo continuo de eventos con filtros de usuario suele acabar con suscripciones manuales, estado duplicado y un único error que deja toda la vista en blanco.',
  decision:
    'El flujo de eventos es RxJS; los filtros son signals. toObservable lleva los filtros al flujo, combineLatest + una función pura de agregación producen el resumen y toSignal lo devuelve a la plantilla. Cada widget aísla sus errores.',
  advantages: [
    'La agregación es una función pura con tests; la vista sólo pinta un signal.',
    'toSignal gestiona la suscripción y la libera al destruir la página.',
    'Un fallo en un widget se captura en su límite, se reporta a ErrorHandler (FrameErrorHandler → FRAME_ERROR al host) y el resto del panel sigue actualizándose.',
  ],
  limitations: [
    'toObservable emite de forma asíncrona (tras el siguiente ciclo de efectos): el primer resumen llega con initialValue.',
    'Con ventanas grandes, recalcular el resumen completo en cada evento sería costoso; ahí convendría agregación incremental.',
  ],
  simulated: 'los despliegues son eventos generados en el navegador cada 1,5 s con un PRNG determinista; no hay servicios reales detrás.',
};

type WidgetState = { ok: true; rows: ServiceRow[] } | { ok: false; error: Error };

@Component({
  selector: 'app-dashboard-page',
  imports: [LabSectionComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-lab-section eyebrow="Signals + RxJS" heading="Panel de despliegues en vivo" [stacked]="true"
      intro="Flujo continuo de eventos con filtros reactivos. Los KPIs, el desglose y la tabla se derivan de una única agregación."
      [explanation]="explanation" [excerpts]="excerpts">
      <div preview class="d-grid gap-4">
        <div class="row g-2 align-items-end">
          <div class="col-6 col-md-3">
            <label class="form-label small mb-1" for="db-service">Servicio</label>
            <select id="db-service" class="form-select form-select-sm" #svc (change)="setService(svc.value)">
              <option value="all">Todos</option>
              @for (s of services; track s) { <option [value]="s">{{ s }}</option> }
            </select>
          </div>
          <div class="col-6 col-md-3">
            <label class="form-label small mb-1" for="db-window">Ventana: últimos {{ windowSize() }}</label>
            <input id="db-window" type="range" class="form-range" min="10" [max]="bufferSize" step="5" [value]="windowSize()" #win (input)="windowSize.set(+win.value)" />
          </div>
          <fieldset class="col-md-4">
            <legend class="form-label small mb-1">Estados</legend>
            <div class="d-flex flex-wrap gap-3">
              @for (s of statuses; track s) {
                <div class="form-check mb-0">
                  <input class="form-check-input" type="checkbox" [id]="'db-st-' + s" [checked]="selected().includes(s)" (change)="toggleStatus(s)" />
                  <label class="form-check-label small" [for]="'db-st-' + s">{{ s }}</label>
                </div>
              }
            </div>
          </fieldset>
          <div class="col-md-2">
            <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill w-100" [attr.aria-pressed]="paused()" (click)="togglePause()">
              {{ paused() ? 'Reanudar' : 'Pausar' }}
            </button>
          </div>
        </div>

        <div class="row g-2" aria-live="off">
          @for (k of kpis(); track k.label) {
            <div class="col-6 col-md-3">
              <div class="border rounded p-2 h-100">
                <p class="small text-body-secondary mb-0">{{ k.label }}</p>
                <p class="h4 mb-0 font-monospace">{{ k.value }}</p>
              </div>
            </div>
          }
        </div>

        <div class="row g-3">
          <section class="col-md-6" aria-labelledby="db-per-service">
            <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
              <h3 id="db-per-service" class="h6 fw-semibold mb-0 me-auto">Tasa de fallo por servicio</h3>
              @if (widget().ok) {
                <button type="button" class="btn btn-sm btn-outline-danger" (click)="breakWidget()">Provocar fallo</button>
              }
            </div>
            @let w = widget();
            @if (w.ok) {
              <ul class="list-unstyled d-grid gap-2 mb-0">
                @for (r of w.rows; track r.service) {
                  <li>
                    <div class="d-flex justify-content-between small"><span class="font-monospace">{{ r.service }}</span><span>{{ r.failureRate }} % · {{ r.failed }}/{{ r.total }}</span></div>
                    <div class="lab-track" aria-hidden="true" style="height: 0.75rem"><span class="lab-bar lab-tone-brand" style="top: 0; bottom: 0; left: 0" [style.width.%]="r.failureRate"></span></div>
                  </li>
                }
              </ul>
            } @else {
              <div class="alert alert-danger small py-2 mb-0" role="alert">
                <p class="mb-2">Widget en estado de error: {{ w.error.message }}. Reportado a ErrorHandler; el resto del panel sigue en vivo.</p>
                <button type="button" class="btn btn-sm btn-outline-danger" (click)="recoverWidget()">Recuperar widget</button>
              </div>
            }
          </section>
          <section class="col-md-6" aria-labelledby="db-recent">
            <h3 id="db-recent" class="h6 fw-semibold mb-2">Últimos despliegues</h3>
            <div class="table-responsive">
              <table class="table table-sm small mb-0">
                <thead><tr><th scope="col">#</th><th scope="col">Servicio</th><th scope="col">Estado</th><th scope="col" class="text-end">Duración</th></tr></thead>
                <tbody class="font-monospace">
                  @for (e of summary().recent; track e.id) {
                    <tr>
                      <td>{{ e.id }}</td><td>{{ e.service }}</td>
                      <td><span class="lab-swatch me-1" [class]="e.status === 'success' ? 'lab-swatch lab-tone-ok' : 'lab-swatch lab-tone-error'"></span>{{ e.status }}</td>
                      <td class="text-end">{{ e.durationSec }} s</td>
                    </tr>
                  } @empty {
                    <tr><td colspan="4" class="text-body-secondary">Sin eventos con estos filtros.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div class="border-top pt-3 d-flex flex-wrap align-items-center gap-2">
          <p class="small text-body-secondary mb-0 me-auto">Excepción no capturada en un manejador de evento: Angular la entrega a ErrorHandler y la app sigue respondiendo.</p>
          <button type="button" class="btn btn-sm btn-outline-secondary" (click)="throwUnhandled()">Lanzar excepción</button>
        </div>
      </div>

      <div inspector>
        <dl class="lab-kv">
          <dt>flujo</dt><dd>{{ paused() ? 'pausado' : 'activo' }} · buffer {{ bufferLength() }}/{{ bufferSize }}</dd>
          <dt>filters (signal)</dt><dd>{{ filtersJson() }}</dd>
          <dt>summary$ emisiones</dt><dd>{{ emissions() }}</dd>
          <dt>widget</dt><dd>{{ widget().ok ? 'ok' : 'error' }}</dd>
          <dt>errores reportados</dt><dd>{{ reported() }}</dd>
          <dt>cadena</dt><dd>filters → toObservable → combineLatest(events$) → map(summarize) → toSignal</dd>
        </dl>
      </div>
    </app-lab-section>
  `,
})
export class DashboardPage {
  private readonly host = inject(HostBridge);
  private readonly errorHandler = inject(ErrorHandler);
  protected readonly explanation = EXPLANATION;
  protected readonly excerpts = DASHBOARD_EXCERPTS;
  protected readonly services = SERVICES;
  protected readonly statuses = DEPLOY_STATUSES;
  protected readonly bufferSize = BUFFER_SIZE;

  protected readonly service = signal<Service | 'all'>('all');
  protected readonly windowSize = signal(30);
  protected readonly selected = signal<readonly DeployStatus[]>(DEPLOY_STATUSES);
  protected readonly paused = signal(false);
  protected readonly widgetFault = signal(false);
  protected readonly emissions = signal(0);
  protected readonly reported = signal(0);

  private readonly filters = computed<DashboardFilters>(() => ({ service: this.service(), window: this.windowSize(), statuses: this.selected() }));
  protected readonly filtersJson = computed(() => JSON.stringify(this.filters()));

  // En SSR/prerender sólo se emite la semilla (sin interval); en el navegador el flujo sigue vivo.
  private readonly events$ = (isPlatformBrowser(inject(PLATFORM_ID))
    ? deployStream(1500, undefined, () => !this.paused())
    : deployStream().pipe(take(1))
  ).pipe(shareReplay({ bufferSize: 1, refCount: true }));

  protected readonly bufferLength = toSignal(this.events$.pipe(map((list) => list.length)), { initialValue: 0 });
  protected readonly summary = toSignal(
    combineLatest([this.events$, toObservable(this.filters)]).pipe(
      map(([events, filters]) => summarize(events, filters)),
      tap(() => this.emissions.update((n) => n + 1)),
    ),
    { initialValue: summarize([], { service: 'all', window: 30, statuses: DEPLOY_STATUSES }) },
  );

  protected readonly kpis = computed(() => {
    const s = this.summary();
    return [
      { label: 'Despliegues', value: String(s.total) },
      { label: 'Tasa de fallo', value: `${s.failureRate} %` },
      { label: 'Duración p50', value: `${s.p50} s` },
      { label: 'Duración p95', value: `${s.p95} s` },
    ];
  });

  /** Límite de error del widget: el fallo queda contenido en este computed. */
  protected readonly widget = computed<WidgetState>(() => {
    try {
      if (this.widgetFault()) throw new Error('Fallo provocado en el widget «por servicio»');
      return { ok: true, rows: this.summary().perService };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error : new Error(String(error)) };
    }
  });

  protected setService(value: string): void {
    this.service.set(SERVICES.find((s) => s === value) ?? 'all');
  }

  protected toggleStatus(status: DeployStatus): void {
    this.selected.update((list) => (list.includes(status) ? list.filter((s) => s !== status) : [...list, status]));
  }

  protected togglePause(): void {
    this.paused.update((v) => !v);
    this.host.reportInteraction('dashboard:stream', this.paused() ? 'pausado' : 'activo');
  }

  protected breakWidget(): void {
    this.widgetFault.set(true);
    const state = this.widget();
    if (!state.ok) {
      this.errorHandler.handleError(state.error);
      this.reported.update((n) => n + 1);
    }
  }

  protected recoverWidget(): void {
    this.widgetFault.set(false);
  }

  protected throwUnhandled(): void {
    this.reported.update((n) => n + 1);
    throw new Error('Excepción no capturada en un manejador del dashboard (demo controlada)');
  }
}
