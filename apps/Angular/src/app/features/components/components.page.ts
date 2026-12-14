import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { HostBridge } from '../../core/host-bridge.service';
import { formatOffset } from '../../shared/lab/event-log';
import { LabSectionComponent, type LabExplanation } from '../../shared/ui/lab-section.component';
import { COMPONENTS_EXCERPTS } from './components.excerpts';
import { LifecycleLog } from './data-access/lifecycle-log';
import { LifecycleProbeComponent } from './presentation/lifecycle-probe.component';
import { PanelComponent } from './presentation/panel.component';
import { QuantityStepperComponent } from './presentation/quantity-stepper.component';

const EXPLANATION: LabExplanation = {
  problem:
    'Los componentes que mezclan estado, presentación y layout acaban con decenas de inputs opcionales y se vuelven difíciles de reutilizar y de probar.',
  decision:
    'Componentes standalone pequeños: el estado vive en la página, los controles exponen model()/input()/output() y los contenedores aceptan contenido por slots en lugar de flags de configuración.',
  advantages: [
    'model() elimina el par input + output «valueChange» escrito a mano y mantiene el two-way binding tipado.',
    'La proyección multi-slot permite variantes sin ramificar la plantilla del contenedor.',
    'El registro de hooks hace visible el orden real: constructor → ngOnChanges → ngOnInit → contenido → vista.',
  ],
  limitations: [
    'Los selectores de slot son atributos: un error tipográfico no falla en compilación, simplemente cae al slot por defecto.',
    'afterNextRender no se ejecuta en SSR/prerender; sólo aparece en el registro dentro del navegador.',
  ],
};

@Component({
  selector: 'app-components-page',
  imports: [LabSectionComponent, PanelComponent, QuantityStepperComponent, LifecycleProbeComponent],
  providers: [LifecycleLog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-lab-section eyebrow="Component Architecture" heading="Composición, contratos y ciclo de vida"
      intro="Contratos de componente con signals, slots de contenido con fallback y una sonda que registra cada hook en el momento en que Angular lo invoca."
      [explanation]="explanation" [excerpts]="excerpts">
      <div preview class="d-grid gap-4">
        <section aria-labelledby="cmp-slots">
          <h3 id="cmp-slots" class="h6 fw-semibold">Proyección multi-slot</h3>
          <div class="row g-3">
            <div class="col-sm-6">
              <app-panel>
                <span panel-title>Licencias del equipo</span>
                <span panel-badge class="badge text-bg-secondary">{{ total() }} en total</span>
                <p class="mb-0">Slot por defecto: {{ seats() }} puestos y {{ licenses() }} licencias.</p>
                <button panel-actions type="button" class="btn btn-sm btn-outline-secondary rounded-pill" (click)="resetCounts()">Restablecer</button>
              </app-panel>
            </div>
            <div class="col-sm-6">
              <app-panel><p class="mb-0">Sin título ni acciones: se muestran los fallbacks del componente.</p></app-panel>
            </div>
          </div>
        </section>

        <section aria-labelledby="cmp-model" class="d-grid gap-2">
          <h3 id="cmp-model" class="h6 fw-semibold mb-0">input · model · output</h3>
          <app-quantity-stepper label="Puestos" [max]="maxSeats()" [(value)]="seats" (limitReached)="onLimit('Puestos', $event)" />
          <app-quantity-stepper label="Licencias" [min]="1" [max]="seats()" [(value)]="licenses" (limitReached)="onLimit('Licencias', $event)" />
          <label class="form-label small mb-0" for="cmp-max">Máximo de puestos (input del primer control)</label>
          <input id="cmp-max" type="range" class="form-range" min="2" max="12" [value]="maxSeats()" #max (input)="maxSeats.set(+max.value)" />
        </section>

        <section aria-labelledby="cmp-life" class="d-grid gap-2">
          <h3 id="cmp-life" class="h6 fw-semibold mb-0">Ciclo de vida</h3>
          <div class="d-flex flex-wrap gap-3 align-items-end">
            <div class="form-check form-switch mb-0">
              <input class="form-check-input" type="checkbox" role="switch" id="cmp-mount" [checked]="mounted()" (change)="toggleProbe()" />
              <label class="form-check-label" for="cmp-mount">Sonda montada</label>
            </div>
            <div class="flex-grow-1" style="min-width: 10rem">
              <label class="form-label small mb-1" for="cmp-label">Input «label» de la sonda</label>
              <input id="cmp-label" class="form-control form-control-sm" [value]="probeLabel()" #lbl (change)="probeLabel.set(lbl.value.trim() || 'sonda')" />
            </div>
          </div>
          @if (mounted()) {
            <app-lifecycle-probe [label]="probeLabel()">
              <p class="mb-0 text-body-secondary">Contenido proyectado desde la página: {{ seats() }} puestos.</p>
            </app-lifecycle-probe>
          }
        </section>
      </div>

      <div inspector class="d-grid gap-3">
        <dl class="lab-kv">
          <dt>seats (model)</dt><dd>{{ seats() }}</dd>
          <dt>licenses (model)</dt><dd>{{ licenses() }}</dd>
          <dt>maxSeats (input)</dt><dd>{{ maxSeats() }}</dd>
          <dt>total (computed)</dt><dd>{{ total() }}</dd>
          <dt>último output</dt><dd>{{ lastOutput() }}</dd>
        </dl>
        <div>
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h3 class="h6 fw-semibold mb-0">Hooks registrados ({{ log.entries().length }})</h3>
            <button type="button" class="btn btn-sm btn-link" (click)="log.clear()">Vaciar</button>
          </div>
          <ol class="list-unstyled lab-scroll lab-log mb-0" aria-label="Registro de hooks, más reciente primero">
            @for (e of log.entries(); track e.id) {
              <li class="py-1 border-bottom"><span class="text-body-secondary">{{ offset(e.at) }}</span> <strong>{{ e.kind }}</strong> {{ e.detail }}</li>
            } @empty {
              <li class="text-body-secondary">Sin eventos.</li>
            }
          </ol>
        </div>
      </div>
    </app-lab-section>
  `,
})
export class ComponentsPage {
  private readonly host = inject(HostBridge);
  protected readonly log = inject(LifecycleLog);
  protected readonly explanation = EXPLANATION;
  protected readonly excerpts = COMPONENTS_EXCERPTS;
  protected readonly offset = formatOffset;

  protected readonly seats = signal(4);
  protected readonly licenses = signal(2);
  protected readonly maxSeats = signal(8);
  protected readonly mounted = signal(true);
  protected readonly probeLabel = signal('sonda-a');
  protected readonly lastOutput = signal('—');
  protected readonly total = computed(() => this.seats() + this.licenses());

  protected onLimit(control: string, limit: 'min' | 'max'): void {
    this.lastOutput.set(`${control}: límite ${limit}`);
    this.host.reportInteraction('components:limit', `${control} ${limit}`);
  }

  protected toggleProbe(): void {
    this.mounted.update((v) => !v);
    this.host.reportInteraction('components:probe', this.mounted() ? 'montada' : 'desmontada');
  }

  protected resetCounts(): void {
    this.seats.set(4);
    this.licenses.set(2);
  }
}
