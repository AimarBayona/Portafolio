import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

const CONCEPTS: [string, string][] = [
  ['Standalone Components', 'Sin NgModules: cada componente declara sus imports'],
  ['Signals', 'Store del dominio, estado derivado con computed, inputs y outputs con signals'],
  ['Dependency Injection', 'Servicios providedIn root, inject() y ErrorHandler propio'],
  ['RxJS', 'Búsqueda con debounceTime/distinctUntilChanged y takeUntilDestroyed'],
  ['Lazy Loading', 'loadComponent y loadChildren por feature'],
  ['Route Guards', 'canMatch funcional que devuelve UrlTree'],
  ['Interceptors', 'HttpInterceptorFn para cabeceras y métricas'],
  ['Reactive Forms', 'FormBuilder tipado, validadores de campo, de grupo y cruzados'],
  ['Modularización por dominio', 'core/, shared/ y features/releases/ con fronteras claras'],
  ['Testing', 'Specs de validadores, store y guard con el runner Vitest de Angular'],
];

@Component({
  selector: 'app-overview',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="d-grid gap-5">
      <header>
        <p class="pf-eyebrow mb-2">Angular 22 · Laboratorio</p>
        <h1 class="display-6 fw-semibold">Enterprise Architecture</h1>
        <p class="lead text-body-secondary mb-4">
          Estructura antes que volumen: fronteras por dominio, inyección de dependencias y flujos reactivos explícitos. Aplicación zoneless,
          OnPush en todos los componentes y Bootstrap 5.3 alineado con los tokens compartidos.
        </p>
        <div class="d-flex flex-wrap gap-2">
          <a routerLink="/cases" class="btn btn-primary rounded-pill px-4">Ver casos técnicos</a>
          <a routerLink="/architecture" class="btn btn-outline-secondary rounded-pill px-4">Arquitectura</a>
        </div>
      </header>
      <section aria-labelledby="ov-concepts">
        <h2 id="ov-concepts" class="pf-eyebrow mb-3">Qué demuestra</h2>
        <div class="row g-3">
          @for (c of concepts; track c[0]) {
            <div class="col-sm-6">
              <div class="card h-100"><div class="card-body">
                <h3 class="h6 fw-semibold mb-1">{{ c[0] }}</h3>
                <p class="small text-body-secondary mb-0">{{ c[1] }}</p>
              </div></div>
            </div>
          }
        </div>
      </section>
      <div class="card"><div class="card-body">
        <p class="pf-eyebrow mb-2">Nota de integridad</p>
        <p class="mb-0 small">
          Angular figura en la trayectoria profesional que se detalla en el portafolio principal. Este laboratorio es una demostración propia:
          los servicios, versiones y equipos son ficticios y no reproducen sistemas, código ni datos de ningún cliente.
        </p>
      </div></div>
    </div>
  `,
})
export class OverviewPage {
  protected readonly concepts = CONCEPTS;
}
