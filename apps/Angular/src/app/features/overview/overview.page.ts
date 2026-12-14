import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HostBridge } from '../../core/host-bridge.service';

type LabEntry = { path: string; title: string; summary: string; apis: string[] };

/** Índice de laboratorios: cada entrada es una ruta lazy con Preview, Inspector, Explicación y Código. */
const LABS: LabEntry[] = [
  {
    path: '/components',
    title: 'Arquitectura de componentes',
    summary: 'Contratos con input/model/output, proyección multi-slot con fallback y registro en vivo de los hooks de ciclo de vida.',
    apis: ['input()', 'model()', 'output()', 'ng-content select', 'afterNextRender'],
  },
  {
    path: '/signals',
    title: 'Signals',
    summary: 'Store compartido por dos componentes hermanos; grafo de dependencias con valores actuales y registro del effect.',
    apis: ['signal', 'computed', 'linkedSignal', 'effect', 'untracked'],
  },
  {
    path: '/di',
    title: 'Inyección de dependencias',
    summary: 'Ids de instancia por scope (root, componente, ruta) y cambio de proveedor en caliente recreando un injector hijo.',
    apis: ['InjectionToken', 'useClass', 'useValue', 'useFactory', 'Route.providers'],
  },
  {
    path: '/rxjs',
    title: 'RxJS',
    summary: 'Búsqueda contra una API simulada con debounce, cancelación, reintentos y comparación visual de operadores de aplanado.',
    apis: ['switchMap', 'concatMap', 'exhaustMap', 'combineLatest', 'retry', 'takeUntilDestroyed'],
  },
  {
    path: '/forms',
    title: 'Reactive Forms',
    summary: 'Formulario tipado generado desde un esquema, filas dinámicas, reglas cruzadas, validación asíncrona y foco en el primer error.',
    apis: ['FormGroup<T>', 'FormArray', 'AsyncValidatorFn', 'form.events'],
  },
  {
    path: '/routing',
    title: 'Routing y guards',
    summary: 'Rutas hijas lazy con canActivate/canMatch según un rol simulado, resolver con estados de carga y error y registro de eventos.',
    apis: ['CanMatchFn', 'CanActivateFn', 'ResolveFn', 'withComponentInputBinding'],
  },
  {
    path: '/dashboard',
    title: 'Dashboard reactivo',
    summary: 'Flujo continuo de eventos con filtros en signals, agregación pura y un widget que aísla sus fallos y los reporta.',
    apis: ['toSignal', 'toObservable', 'shareReplay', 'ErrorHandler'],
  },
  {
    path: '/cases',
    title: 'Caso «releases»',
    summary: 'Dominio completo: store, API vía HttpClient con interceptor, formulario con reglas de negocio y ruta protegida por feature flag.',
    apis: ['HttpInterceptorFn', 'canMatch', 'FormBuilder'],
  },
  {
    path: '/architecture',
    title: 'Arquitectura',
    summary: 'Estructura real de carpetas, capas core / shared / data-access / presentation y reglas de dependencia.',
    apis: ['loadComponent', 'loadChildren', 'SSR / prerender'],
  },
];

@Component({
  selector: 'app-overview',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="d-grid gap-5">
      <header>
        <p class="pf-eyebrow mb-2">Angular 22 · Enterprise Lab</p>
        <h1 class="display-6 fw-semibold">Angular a escala de equipo</h1>
        <p class="lead text-body-secondary mb-0">
          Siete laboratorios ejecutables, un caso de dominio completo y la arquitectura que los organiza. Cada laboratorio muestra la demo,
          su estado interno en vivo, la decisión técnica con sus costes y el código real que la implementa. Aplicación zoneless, componentes
          standalone OnPush, rutas lazy y prerender.
        </p>
      </header>

      <section aria-labelledby="ov-labs">
        <h2 id="ov-labs" class="pf-eyebrow mb-3">Laboratorios</h2>
        <ol class="row g-3 list-unstyled mb-0">
          @for (lab of labs; track lab.path; let i = $index) {
            <li class="col-md-6">
              <a class="card h-100 text-reset text-decoration-none lab-card" [routerLink]="lab.path" (click)="open(lab.path)">
                <div class="card-body d-grid gap-2">
                  <p class="pf-eyebrow mb-0">{{ (i + 1).toString().padStart(2, '0') }} · {{ lab.path }}</p>
                  <h3 class="h6 fw-semibold mb-0">{{ lab.title }}</h3>
                  <p class="small text-body-secondary mb-0">{{ lab.summary }}</p>
                  <ul class="list-unstyled d-flex flex-wrap gap-1 mb-0" aria-label="APIs">
                    @for (api of lab.apis; track api) { <li class="badge text-bg-light border font-monospace fw-normal">{{ api }}</li> }
                  </ul>
                </div>
              </a>
            </li>
          }
        </ol>
      </section>

      <div class="card"><div class="card-body">
        <p class="pf-eyebrow mb-2">Nota de integridad</p>
        <p class="mb-0 small">
          Angular figura en la trayectoria profesional que se detalla en el portafolio principal. Este laboratorio es una demostración propia:
          los datos, servicios, equipos y APIs son ficticios o simulados (cada sección indica qué se simula) y no reproducen sistemas, código ni
          datos de ningún cliente.
        </p>
      </div></div>
    </div>
  `,
  styles: `
    .lab-card { transition: border-color var(--motion-fast) var(--motion-ease), transform var(--motion-fast) var(--motion-ease); }
    .lab-card:hover, .lab-card:focus-visible { border-color: var(--color-brand); transform: translateY(-2px); }
  `,
})
export class OverviewPage {
  private readonly host = inject(HostBridge);
  protected readonly labs = LABS;

  protected open(path: string): void {
    this.host.reportInteraction('overview:open', path);
  }
}
