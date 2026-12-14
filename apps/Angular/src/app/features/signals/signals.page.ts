import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { HostBridge } from '../../core/host-bridge.service';
import { formatOffset } from '../../shared/lab/event-log';
import { LabSectionComponent, type LabExplanation } from '../../shared/ui/lab-section.component';
import { OrderDraftStore } from './data-access/order-draft.store';
import { OrderSummaryComponent } from './presentation/order-summary.component';
import { PlanPickerComponent } from './presentation/plan-picker.component';
import { SIGNALS_EXCERPTS } from './signals.excerpts';

const EXPLANATION: LabExplanation = {
  problem:
    'Dos componentes hermanos necesitan el mismo estado. Pasarlo por el padre con inputs/outputs acopla la jerarquía; un Subject compartido obliga a suscribirse y a gestionar el valor inicial.',
  decision:
    'Un store de signals provisto en la página. El estado fuente son signals, todo lo derivado es computed, la cantidad es un linkedSignal (editable pero dependiente del plan) y un único effect hace de auditoría.',
  advantages: [
    'Las derivaciones son perezosas y memorizadas: «total» sólo se recalcula si cambia algo de su grafo.',
    'El effect sólo se dispara cuando cambia su dependencia real: un cupón inválido no lo ejecuta.',
    'Cada hermano depende del store, no del otro; se pueden mover o reemplazar por separado.',
  ],
  limitations: [
    'Los effects no son para propagar estado (eso es computed/linkedSignal); usarlos así crea ciclos difíciles de seguir.',
    'El grafo del inspector está declarado a mano: Angular no expone el grafo de dependencias en una API pública.',
  ],
};

@Component({
  selector: 'app-signals-page',
  imports: [LabSectionComponent, PlanPickerComponent, OrderSummaryComponent],
  providers: [OrderDraftStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-lab-section eyebrow="Signals" heading="Estado reactivo sin suscripciones"
      intro="Dos componentes hermanos comparten un store de signals. Cambia el plan, la cantidad o el cupón y sigue cómo se propaga por el grafo."
      [explanation]="explanation" [excerpts]="excerpts">
      <div preview class="row g-4">
        <div class="col-md-6"><app-plan-picker /></div>
        <div class="col-md-6"><app-order-summary /></div>
      </div>

      <div inspector class="d-grid gap-3">
        <div class="table-responsive">
          <table class="table table-sm small mb-0 align-middle">
            <caption class="visually-hidden">Grafo de dependencias con valores actuales</caption>
            <thead><tr><th scope="col">Nodo</th><th scope="col">Tipo</th><th scope="col">Lee</th><th scope="col">Valor</th></tr></thead>
            <tbody>
              @for (n of store.graph(); track n.id + ':' + n.value) {
                <tr class="lab-flash">
                  <th scope="row" class="font-monospace fw-medium">{{ n.id }}</th>
                  <td><span class="badge" [class]="badge[n.kind]">{{ n.kind }}</span></td>
                  <td class="font-monospace text-body-secondary">{{ n.deps.join(', ') || '—' }}</td>
                  <td class="font-monospace text-break">{{ n.value }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div>
          <h3 class="h6 fw-semibold">Ejecuciones del effect</h3>
          <ol class="list-unstyled lab-log lab-scroll mb-0" aria-label="Registro del effect, más reciente primero">
            @for (e of store.auditEntries(); track e.id) {
              <li class="py-1 border-bottom"><span class="text-body-secondary">{{ offset(e.at) }}</span> {{ e.detail }}</li>
            }
          </ol>
        </div>
      </div>
    </app-lab-section>
  `,
})
export class SignalsPage {
  protected readonly store = inject(OrderDraftStore);
  protected readonly explanation = EXPLANATION;
  protected readonly excerpts = SIGNALS_EXCERPTS;
  protected readonly offset = formatOffset;
  protected readonly badge: Record<string, string> = {
    signal: 'text-bg-secondary',
    linkedSignal: 'text-bg-info',
    computed: 'text-bg-light border',
    effect: 'text-bg-warning',
  };

  constructor() {
    const host = inject(HostBridge);
    // Notifica al host el plan elegido (interacción relevante), no cada pulsación.
    effect(() => host.reportInteraction('signals:plan', this.store.planId()));
  }
}
