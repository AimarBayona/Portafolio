import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { formatEur } from '../../../shared/lab/format';
import { OrderDraftStore } from '../data-access/order-draft.store';

/** Hermano B: sólo lee estado derivado. Se actualiza porque lee signals, no por eventos. */
@Component({
  selector: 'app-order-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="d-grid gap-2" aria-labelledby="sg-summary">
      <h3 id="sg-summary" class="h6 fw-semibold mb-0">Resumen (componente B)</h3>
      <dl class="lab-kv">
        <dt>Plan</dt><dd>{{ store.plan().name }} × {{ store.quantity() }}</dd>
        <dt>Subtotal</dt><dd>{{ eur(store.subtotal()) }}</dd>
        <dt>Descuento</dt><dd>−{{ eur(store.discount()) }}</dd>
        <dt>Total</dt><dd class="fw-semibold">{{ eur(store.total()) }}</dd>
      </dl>
    </section>
  `,
})
export class OrderSummaryComponent {
  protected readonly store = inject(OrderDraftStore);
  protected readonly eur = formatEur;
}
