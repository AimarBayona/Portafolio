import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { formatEur } from '../../../shared/lab/format';
import { PRICING_POLICY, TaxCalculator } from '../data-access/di-lab';

/** Consumidor de la abstracción: sólo conoce el token, no la implementación concreta. */
@Component({
  selector: 'app-pricing-quote',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dl class="lab-kv">
      <dt>Política</dt><dd>{{ policy.label }}</dd>
      <dt>Instancia</dt><dd>{{ policy.id }}</dd>
      <dt>Base 100</dt><dd>{{ eur(policy.quote(100)) }}</dd>
      <dt>Con impuesto ({{ tax.region }})</dt><dd>{{ eur(tax.withTax(policy.quote(100))) }}</dd>
    </dl>
  `,
})
export class PricingQuoteComponent {
  protected readonly policy = inject(PRICING_POLICY);
  protected readonly tax = inject(TaxCalculator);
  protected readonly eur = formatEur;
}
