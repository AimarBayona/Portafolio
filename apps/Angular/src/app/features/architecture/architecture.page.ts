import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-architecture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="d-grid gap-4">
      <header>
        <p class="pf-eyebrow mb-2">Arquitectura</p>
        <h1 class="h2 fw-semibold">Fronteras y dependencias</h1>
        <p class="text-body-secondary mb-0">
          Organización por feature. Dentro de cada feature, la lógica (data-access) no conoce la vista (presentation) y las páginas sólo
          componen. Las dependencias apuntan hacia core y shared, nunca al revés.
        </p>
      </header>

      <section aria-labelledby="arch-layers">
        <h2 id="arch-layers" class="pf-eyebrow mb-3">Capas</h2>
        <div class="row g-3">
          @for (l of layers; track l.name) {
            <div class="col-md-6">
              <div class="card h-100"><div class="card-body">
                <h3 class="h6 fw-semibold font-monospace">{{ l.name }}</h3>
                <p class="small mb-2">{{ l.role }}</p>
                <p class="small text-body-secondary mb-0"><strong>Regla:</strong> {{ l.rule }}</p>
              </div></div>
            </div>
          }
        </div>
      </section>

      <section aria-labelledby="arch-tree">
        <h2 id="arch-tree" class="pf-eyebrow mb-3">Estructura real</h2>
        <pre class="pf-code" tabindex="0" aria-label="Árbol de carpetas de src/app">{{ tree }}</pre>
      </section>

      <section aria-labelledby="arch-flow">
        <h2 id="arch-flow" class="pf-eyebrow mb-3">Integración con el host</h2>
        <div class="row g-3">
          @for (b of blocks; track b[0]) {
            <div class="col-md-4">
              <div class="card h-100"><div class="card-body">
                <h3 class="h6 fw-semibold">{{ b[0] }}</h3>
                <p class="small text-body-secondary mb-0">{{ b[1] }}</p>
              </div></div>
            </div>
          }
        </div>
      </section>
    </div>
  `,
})
export class ArchitecturePage {
  protected readonly layers = [
    {
      name: 'core/',
      role: 'Singletons de aplicación: puente con el host, ErrorHandler, interceptor HTTP y su registro.',
      rule: 'Sin dependencias de features. Se provee una vez (root o app.config).',
    },
    {
      name: 'shared/',
      role: 'UI de presentación reutilizable (lab-section, code-viewer, case-study) y utilidades puras (EventLog, dedent).',
      rule: 'Sin estado de dominio ni servicios de features; sólo inputs, outputs y funciones puras.',
    },
    {
      name: 'features/<x>/data-access/',
      role: 'Stores, servicios, validadores, guards, resolvers y lógica pura del dominio. Es lo que cubren los specs.',
      rule: 'No importa componentes. Se puede probar sin renderizar nada.',
    },
    {
      name: 'features/<x>/presentation/',
      role: 'Componentes de vista del feature. Reciben datos por inputs o leen un store inyectado.',
      rule: 'No accede a HTTP ni a otros features. La página (<x>.page.ts) compone y provee el scope.',
    },
  ];

  protected readonly tree = `apps/Angular/src/app
├── core/                         # singletons transversales
│   ├── host-bridge.service.ts    # @portfolio/contracts encapsulado en DI + FRAME_SECTIONS
│   ├── frame-error-handler.ts    # ErrorHandler → FRAME_ERROR
│   └── http/                     # interceptor funcional + RequestLogStore
├── shared/
│   ├── lab/                      # EventLog, CodeExcerpt/dedent (lógica pura)
│   └── ui/                       # lab-section, code-viewer, case-study
├── features/
│   ├── overview/                 # índice de laboratorios
│   ├── components/               # data-access/ (lifecycle-log, stepper-logic) · presentation/ (panel, stepper, sonda)
│   ├── signals/                  # data-access/order-draft.store · presentation/ (plan-picker, order-summary)
│   ├── di/                       # data-access/di-lab (tokens, scopes) · di.routes (providers de dominio)
│   ├── rxjs/                     # data-access/ (API simulada, flujo, aplanado) · presentation/ (marble, carriles)
│   ├── forms/                    # data-access/ (esquema, validadores) · presentation/schema-field
│   ├── routing/                  # data-access/ (guards, resolver) · presentation/ (vistas hijas lazy)
│   ├── dashboard/                # data-access/deploy-metrics (agregación pura, flujo simulado)
│   ├── releases/                 # caso /cases: data/ (api, store, validators) + feature-flags
│   ├── architecture/
│   └── pages.smoke.spec.ts       # render de todas las páginas en modo desarrollo
├── code-excerpts.spec.ts         # los extractos de «Código» deben existir en el archivo real
├── app.config.ts                 # router, http, hydration, ErrorHandler, conexión con el host
├── app.routes.ts                 # una ruta lazy por sección
└── app.routes.server.ts          # prerender salvo rutas dependientes de estado de cliente`;

  protected readonly blocks: [string, string][] = [
    ['Host → App', 'HostBridge traduce NAVIGATE en router.navigate y aplica THEME (data-theme y data-bs-theme).'],
    ['App → Host', 'NavigationEnd → ROUTE; acciones relevantes de los laboratorios → INTERACTION; ErrorHandler → FRAME_ERROR.'],
    ['Render', 'Zoneless + OnPush + signals. Prerender de las rutas públicas; /routing/* y /cases/admin se renderizan en cliente.'],
  ];
}
