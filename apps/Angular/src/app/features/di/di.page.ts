import { ChangeDetectionStrategy, Component, Injector, ViewContainerRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { HostBridge } from '../../core/host-bridge.service';
import { LabSectionComponent, type LabExplanation } from '../../shared/ui/lab-section.component';
import { AuditTrail, PRICING_POLICY, PROVIDER_KINDS, TaxCalculator, pricingProviders, type ProviderKind } from './data-access/di-lab';
import { DI_EXCERPTS } from './di.excerpts';
import { PricingQuoteComponent } from './presentation/pricing-quote.component';
import { ScopeProbeComponent } from './presentation/scope-probe.component';

const EXPLANATION: LabExplanation = {
  problem:
    'Si cada servicio es un singleton global, el estado se filtra entre pantallas y no se puede cambiar una implementación sin tocar a sus consumidores.',
  decision:
    'Elegir el scope de forma explícita: root para lo transversal, providers de componente para estado local, providers de ruta para un dominio y un InjectionToken como contrato de la estrategia de precios.',
  advantages: [
    'Los consumidores dependen del token, no de la clase: la implementación se decide al configurar el injector.',
    'Los ids demuestran el scope: root se repite, cada sonda tiene su contador y el dominio vive en el injector de la ruta.',
    'useValue reutiliza el mismo objeto; useClass y useFactory crean una instancia por injector.',
  ],
  limitations: [
    'Injector.create a mano es útil para demostrar el mecanismo; en una app real la variación suele ir en Route.providers o en providers de componente.',
    'Los injectors de ruta no se destruyen al salir de la ruta: el servicio de dominio vive mientras viva la aplicación.',
  ],
};

@Component({
  selector: 'app-di-page',
  imports: [LabSectionComponent, ScopeProbeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-lab-section eyebrow="Dependency Injection" heading="Scopes, tokens y proveedores intercambiables"
      intro="Mismo servicio, distinto injector: los identificadores de instancia muestran qué comparte cada scope y qué se crea de nuevo."
      [explanation]="explanation" [excerpts]="excerpts">
      <div preview class="d-grid gap-4">
        <section aria-labelledby="di-scopes" class="d-grid gap-2">
          <h3 id="di-scopes" class="h6 fw-semibold mb-0">Root frente a componente</h3>
          <div class="row g-3">
            <div class="col-sm-6"><app-scope-probe name="Sonda A" /></div>
            <div class="col-sm-6"><app-scope-probe name="Sonda B" /></div>
          </div>
        </section>

        <section aria-labelledby="di-swap" class="d-grid gap-2">
          <h3 id="di-swap" class="h6 fw-semibold mb-0">PRICING_POLICY en un injector hijo</h3>
          <fieldset>
            <legend class="form-label small mb-1">Provider aplicado</legend>
            <div class="d-flex flex-wrap gap-3">
              @for (k of kinds; track k) {
                <div class="form-check">
                  <input class="form-check-input" type="radio" name="di-kind" [id]="'di-' + k" [checked]="k === kind()" (change)="select(k)" />
                  <label class="form-check-label font-monospace small" [for]="'di-' + k">{{ k }}</label>
                </div>
              }
            </div>
          </fieldset>
          <div class="border rounded p-3">
            <ng-container #quoteHost />
          </div>
          <div><button type="button" class="btn btn-sm btn-outline-secondary rounded-pill" (click)="recreate()">Recrear injector con el mismo provider</button></div>
        </section>
      </div>

      <div inspector class="d-grid gap-3">
        <dl class="lab-kv">
          <dt>AuditTrail (root)</dt><dd>{{ audit.id }}</dd>
          <dt>eventos en root</dt><dd>{{ audit.size() }}</dd>
          <dt>último</dt><dd>{{ audit.last() }}</dd>
          <dt>TaxCalculator (ruta)</dt><dd>{{ tax.id }} · {{ tax.region }} · {{ tax.ratePercent }}%</dd>
          <dt>injector hijo</dt><dd>generación {{ generation() }} · {{ kind() }}</dd>
          <dt>PRICING_POLICY</dt><dd>{{ policy().id }}</dd>
        </dl>
        <p class="small text-body-secondary mb-0">
          Con <code>useValue</code> el id no cambia al recrear el injector; con <code>useClass</code> y <code>useFactory</code> cambia cada vez;
          con la factory del token se resuelve en root y se reutiliza.
        </p>
      </div>
    </app-lab-section>
  `,
})
export class DiPage {
  private readonly injector = inject(Injector);
  private readonly host = inject(HostBridge);
  protected readonly audit = inject(AuditTrail);
  protected readonly tax = inject(TaxCalculator);
  protected readonly explanation = EXPLANATION;
  protected readonly excerpts = DI_EXCERPTS;
  protected readonly kinds = PROVIDER_KINDS;
  private readonly quoteHost = viewChild.required('quoteHost', { read: ViewContainerRef });

  protected readonly kind = signal<ProviderKind>('token-factory');
  protected readonly generation = signal(1);

  /** Cada cambio crea un injector hijo nuevo. */
  protected readonly childInjector = computed(() => {
    this.generation();
    return Injector.create({ providers: pricingProviders(this.kind()), parent: this.injector, name: `pricing-${this.kind()}` });
  });
  protected readonly policy = computed(() => this.childInjector().get(PRICING_POLICY));

  constructor() {
    // El consumidor se recrea con el injector hijo: lo que inyecte se resuelve primero ahí.
    effect((onCleanup) => {
      const injector = this.childInjector();
      const host = this.quoteHost();
      host.clear();
      host.createComponent(PricingQuoteComponent, { injector });
      // Al cambiar de injector (o destruir la página) se destruye el anterior y sus servicios.
      onCleanup(() => {
        host.clear();
        injector.destroy();
      });
    });
  }

  protected select(kind: ProviderKind): void {
    this.kind.set(kind);
    this.generation.update((g) => g + 1);
    this.audit.record(`PRICING_POLICY → ${kind}`);
    this.host.reportInteraction('di:provider', kind);
  }

  protected recreate(): void {
    this.generation.update((g) => g + 1);
    this.audit.record(`injector recreado (${this.kind()})`);
  }
}
