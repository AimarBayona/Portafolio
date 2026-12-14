import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { OrderDraftStore, PLANS } from '../data-access/order-draft.store';

/** Hermano A: sólo escribe en el store. No conoce al componente que muestra el resumen. */
@Component({
  selector: 'app-plan-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset class="d-grid gap-2">
      <legend class="h6 fw-semibold">Configuración (componente A)</legend>
      <div>
        <label class="form-label small mb-1" for="sg-plan">Plan</label>
        <select id="sg-plan" class="form-select form-select-sm" #plan (change)="selectPlan(plan.value)">
          @for (p of plans; track p.id) {
            <option [value]="p.id" [selected]="p.id === store.planId()">{{ p.name }} · {{ p.unitPrice }} €/u · {{ p.minQty }}–{{ p.maxQty }}</option>
          }
        </select>
      </div>
      <div>
        <label class="form-label small mb-1" for="sg-qty">Cantidad (linkedSignal)</label>
        <input id="sg-qty" type="number" class="form-control form-control-sm" [min]="store.plan().minQty" [max]="store.plan().maxQty"
          [value]="store.quantity()" #qty (change)="store.setQuantity(+qty.value)" aria-describedby="sg-qty-hint" />
        <p id="sg-qty-hint" class="form-text mb-0">Al cambiar de plan conserva el valor, ajustado al rango {{ store.plan().minQty }}–{{ store.plan().maxQty }}.</p>
      </div>
      <div>
        <label class="form-label small mb-1" for="sg-coupon">Cupón (prueba LAB10 o LAB25)</label>
        <input id="sg-coupon" class="form-control form-control-sm" autocomplete="off" [value]="store.couponCode()" #coupon (input)="store.couponCode.set(coupon.value)" />
      </div>
    </fieldset>
  `,
})
export class PlanPickerComponent {
  protected readonly store = inject(OrderDraftStore);
  protected readonly plans = PLANS;

  protected selectPlan(id: string): void {
    const plan = PLANS.find((p) => p.id === id);
    if (plan) this.store.planId.set(plan.id);
  }
}
