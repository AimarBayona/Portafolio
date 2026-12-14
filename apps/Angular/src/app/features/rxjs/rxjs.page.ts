import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import type { Subscription } from 'rxjs';
import { HostBridge } from '../../core/host-bridge.service';
import { formatOffset } from '../../shared/lab/event-log';
import { LabSectionComponent, type LabExplanation } from '../../shared/ui/lab-section.component';
import { CatalogSearchFlow, DEBOUNCE_MS, FLOW_STAGES } from './data-access/catalog-search.flow';
import { STRATEGIES, flatteningScenario, timelineScale, type Lane, type Strategy } from './data-access/flattening-lab';
import type { Category } from './data-access/simulated-catalog.api';
import { FlatteningBoardComponent } from './presentation/flattening-board.component';
import { MarbleTimelineComponent } from './presentation/marble-timeline.component';
import { RXJS_EXCERPTS } from './rxjs.excerpts';

const EXPLANATION: LabExplanation = {
  problem:
    'Una búsqueda que lanza una petición por pulsación satura el backend y puede pintar respuestas antiguas encima de las nuevas si llegan desordenadas.',
  decision:
    'debounceTime + distinctUntilChanged reducen las peticiones; combineLatest une texto y filtros; switchMap cancela la petición obsoleta; retry con espera y catchError convierten el fallo en estado de la vista.',
  advantages: [
    'La cancelación es explícita: la respuesta de una petición obsoleta nunca llega a la vista.',
    'El error queda contenido en el flujo interno; el stream principal sigue vivo y acepta nuevas búsquedas.',
    'takeUntilDestroyed libera la suscripción al destruir la página, sin ngOnDestroy manual.',
  ],
  limitations: [
    'switchMap no es adecuado para escrituras (POST/PUT): cancelar en el cliente no deshace el efecto en el servidor; ahí encaja concatMap o exhaustMap.',
    'Los tiempos del registro son de reloj real del navegador; con la pestaña en segundo plano los timers se ralentizan.',
  ],
  simulated:
    'la «API simulada» es un timer de RxJS con latencia y tasa de error configurables sobre un catálogo ficticio en memoria; no hay red.',
};

const CATEGORIES: { value: Category | 'all'; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'ui', label: 'UI' },
  { value: 'data', label: 'Datos' },
  { value: 'infra', label: 'Infraestructura' },
];

const emptyBoards = (): Record<Strategy, Lane[]> => ({ switchMap: [], mergeMap: [], concatMap: [], exhaustMap: [] });

@Component({
  selector: 'app-rxjs-page',
  imports: [LabSectionComponent, MarbleTimelineComponent, FlatteningBoardComponent],
  providers: [CatalogSearchFlow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-lab-section eyebrow="RxJS" heading="Flujos reactivos inspeccionables" [stacked]="true"
      intro="Cada operador del flujo escribe en el registro al emitir. Escribe rápido, cambia filtros a mitad de petición o sube la tasa de error para ver cancelaciones y reintentos."
      [explanation]="explanation" [excerpts]="excerpts">
      <div preview class="d-grid gap-4">
        <fieldset class="row g-3">
          <legend class="h6 fw-semibold">API simulada</legend>
          <div class="col-sm-6">
            <label class="form-label small mb-1" for="rx-lat">Latencia: {{ latency() }} ms</label>
            <input id="rx-lat" type="range" class="form-range" min="100" max="1500" step="50" [value]="latency()" #lat (input)="setLatency(+lat.value)" />
          </div>
          <div class="col-sm-6">
            <label class="form-label small mb-1" for="rx-err">Tasa de error: {{ errorRate() }} %</label>
            <input id="rx-err" type="range" class="form-range" min="0" max="80" step="5" [value]="errorRate()" #err (input)="setErrorRate(+err.value)" />
          </div>
        </fieldset>

        <section aria-labelledby="rx-search" class="d-grid gap-2">
          <h3 id="rx-search" class="h6 fw-semibold mb-0">Búsqueda: debounce {{ debounce }} ms · switchMap · retry(2) · catchError</h3>
          <div class="row g-2">
            <div class="col-sm-6">
              <label class="form-label small mb-1" for="rx-term">Módulo</label>
              <input id="rx-term" class="form-control form-control-sm" type="search" autocomplete="off" placeholder="billing, data…" #term (input)="flow.input(term.value)" />
            </div>
            <div class="col-6 col-sm-3">
              <label class="form-label small mb-1" for="rx-cat">Categoría</label>
              <select id="rx-cat" class="form-select form-select-sm" #cat (change)="setCategory(cat.value)">
                @for (c of categories; track c.value) { <option [value]="c.value">{{ c.label }}</option> }
              </select>
            </div>
            <div class="col-6 col-sm-3 d-flex align-items-end">
              <div class="form-check mb-1">
                <input class="form-check-input" type="checkbox" id="rx-stable" #stable (change)="flow.onlyStable$.next(stable.checked)" />
                <label class="form-check-label small" for="rx-stable">Sólo estables</label>
              </div>
            </div>
          </div>
          <div aria-live="polite" class="small">
            @switch (flow.state().status) {
              @case ('loading') { <p class="text-body-secondary mb-1">Consultando API simulada…</p> }
              @case ('error') {
                <div class="alert alert-danger py-2 mb-1 d-flex flex-wrap align-items-center gap-2">
                  <span class="me-auto">{{ errorMessage() }} (tras {{ maxRetries }} reintentos). El flujo sigue activo.</span>
                  <button type="button" class="btn btn-sm btn-outline-danger" (click)="retry()">Reintentar</button>
                </div>
              }
              @default { <p class="text-body-secondary mb-1">{{ flow.state().results.length }} resultados.</p> }
            }
          </div>
          <ul class="list-unstyled d-flex flex-wrap gap-2 mb-0" [class.opacity-50]="flow.state().status === 'loading'">
            @for (m of flow.state().results; track m.id) {
              <li class="badge rounded-pill text-bg-light border font-monospace fw-normal">{{ m.name }} · {{ m.category }}{{ m.stable ? '' : ' · beta' }}</li>
            }
          </ul>
        </section>

        <section aria-labelledby="rx-flat" class="d-grid gap-2">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <h3 id="rx-flat" class="h6 fw-semibold mb-0 me-auto">switchMap · mergeMap · concatMap · exhaustMap</h3>
            <button type="button" class="btn btn-sm btn-primary rounded-pill px-3" (click)="runComparison()">Emitir 4 peticiones</button>
          </div>
          <p class="small text-body-secondary mb-0">
            Mismas emisiones (en {{ emitAt().join(', ') }} ms) y misma latencia para las cuatro estrategias. Punto: emisión; barra: petición.
          </p>
          <div class="row g-2">
            @for (s of strategies; track s) {
              <div class="col-md-6"><app-flattening-board [strategy]="s" [lanes]="boards()[s]" [scaleMs]="scale()" /></div>
            }
          </div>
          <p class="small mb-0 d-flex flex-wrap gap-3">
            <span><span class="lab-swatch lab-tone-ok"></span> completada</span>
            <span><span class="lab-swatch lab-tone-cancel"></span> cancelada</span>
            <span><span class="lab-swatch lab-tone-active"></span> en curso</span>
            <span><span class="lab-swatch lab-tone-muted"></span> en cola / ignorada</span>
          </p>
        </section>
      </div>

      <div inspector class="d-grid gap-3">
        <app-marble-timeline [entries]="flow.log.entries()" [stages]="stages" />
        <div class="d-flex justify-content-between align-items-center">
          <h3 class="h6 fw-semibold mb-0">Emisiones ({{ flow.log.entries().length }})</h3>
          <button type="button" class="btn btn-sm btn-link" (click)="flow.log.clear()">Vaciar</button>
        </div>
        <div class="table-responsive lab-scroll">
          <table class="table table-sm small mb-0">
            <caption class="visually-hidden">Registro de emisiones, más reciente primero</caption>
            <thead><tr><th scope="col">t</th><th scope="col">Etapa</th><th scope="col">Valor</th></tr></thead>
            <tbody class="font-monospace">
              @for (e of flow.log.entries(); track e.id) {
                <tr><td class="text-nowrap">{{ offset(e.at) }}</td><td>{{ e.kind }}</td><td class="text-break">{{ e.detail }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </app-lab-section>
  `,
})
export class RxjsPage {
  private readonly host = inject(HostBridge);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly flow = inject(CatalogSearchFlow);
  protected readonly explanation = EXPLANATION;
  protected readonly excerpts = RXJS_EXCERPTS;
  protected readonly categories = CATEGORIES;
  protected readonly strategies = STRATEGIES;
  protected readonly stages = FLOW_STAGES;
  protected readonly offset = formatOffset;
  protected readonly debounce = DEBOUNCE_MS;
  protected readonly maxRetries = 2;

  protected readonly latency = signal(600);
  protected readonly errorRate = signal(20);
  protected readonly boards = signal(emptyBoards());
  protected readonly emitAt = computed(() => {
    const l = this.latency();
    return [0, Math.round(l * 0.35), Math.round(l * 0.7), Math.round(l * 2)];
  });
  protected readonly scale = computed(() => timelineScale(this.emitAt(), this.emitAt().map(() => this.latency())));
  protected readonly errorMessage = computed(() => {
    const state = this.flow.state();
    return state.status === 'error' ? state.message : '';
  });
  private comparison: Subscription[] = [];

  constructor() {
    // El flujo usa timers: sólo se arranca en el navegador (no en SSR/prerender).
    afterNextRender(() => this.flow.connect());
    this.destroyRef.onDestroy(() => this.stopComparison());
  }

  protected setLatency(value: number): void {
    this.latency.set(value);
    this.flow.config$.next({ ...this.flow.config$.value, latencyMs: value });
  }

  protected setErrorRate(value: number): void {
    this.errorRate.set(value);
    this.flow.config$.next({ ...this.flow.config$.value, errorRate: value / 100 });
  }

  protected setCategory(value: string): void {
    const match = CATEGORIES.find((c) => c.value === value);
    if (match) this.flow.category$.next(match.value);
  }

  protected retry(): void {
    this.flow.retryNow();
    this.host.reportInteraction('rxjs:retry', `errorRate=${this.errorRate()}%`);
  }

  protected runComparison(): void {
    this.stopComparison();
    this.boards.set(emptyBoards());
    const emitAt = this.emitAt();
    const durations = emitAt.map(() => this.latency());
    this.comparison = STRATEGIES.map((s) =>
      flatteningScenario(s, emitAt, durations).subscribe((lanes) => this.boards.update((b) => ({ ...b, [s]: lanes }))),
    );
    this.host.reportInteraction('rxjs:flattening', `latency=${this.latency()}ms`);
  }

  private stopComparison(): void {
    for (const sub of this.comparison) sub.unsubscribe();
    this.comparison = [];
  }
}
