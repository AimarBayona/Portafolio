import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-architecture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="d-grid gap-4">
      <header>
        <p class="pf-eyebrow mb-2">Arquitectura</p>
        <h1 class="h2 fw-semibold">Fronteras y dependencias</h1>
        <p class="text-body-secondary mb-0">Las dependencias apuntan hacia dentro: features usan core y shared, nunca al revés.</p>
      </header>
      <pre class="pf-code">{{ tree }}</pre>
      <div class="row g-3">
        @for (b of blocks; track b[0]) {
          <div class="col-md-4">
            <div class="card h-100"><div class="card-body">
              <h2 class="h6 fw-semibold">{{ b[0] }}</h2>
              <p class="small text-body-secondary mb-0">{{ b[1] }}</p>
            </div></div>
          </div>
        }
      </div>
    </div>
  `,
})
export class ArchitecturePage {
  protected readonly tree = `apps/Angular/src/app
├── core/                      # singletons transversales (una sola instancia)
│   ├── host-bridge.service.ts # @portfolio/contracts encapsulado en DI
│   ├── frame-error-handler.ts # ErrorHandler → FRAME_ERROR
│   └── http/                  # interceptor + RequestLogStore (signals)
├── shared/ui/                 # componentes de presentación sin estado de dominio
├── features/
│   ├── overview/  architecture/
│   └── releases/              # dominio: data/ (api, store, model, validators)
│       ├── releases.routes.ts # loadChildren bajo /cases
│       └── feature-flags.ts   # FeatureFlags + guard canMatch
├── app.config.ts              # providers: router, http, hydration, ErrorHandler
└── app.routes.ts              # rutas lazy por feature`;

  protected readonly blocks: [string, string][] = [
    ['Host → App', 'HostBridge traduce NAVIGATE en router.navigate y aplica THEME (data-theme y data-bs-theme).'],
    ['App → Host', 'NavigationEnd → ROUTE; interacciones de las demos → INTERACTION; ErrorHandler → FRAME_ERROR.'],
    ['Render', 'Zoneless + OnPush + signals. Prerender (SSR) de las rutas públicas; la ruta protegida se renderiza en cliente.'],
  ];
}
