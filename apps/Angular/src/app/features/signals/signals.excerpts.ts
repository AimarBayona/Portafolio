import type { CodeExcerpt } from '../../shared/lab/code-excerpt';

/** Copias literales; `code-excerpts.spec.ts` comprueba que siguen presentes en cada archivo. */
export const SIGNALS_EXCERPTS: readonly CodeExcerpt[] = [
  {
    title: 'linkedSignal + computed',
    file: 'features/signals/data-access/order-draft.store.ts',
    code: `
  readonly quantity = linkedSignal<Plan, number>({
    source: this.plan,
    computation: (plan, previous) => (previous ? clamp(previous.value, plan.minQty, plan.maxQty) : plan.minQty),
  });

  readonly subtotal = computed(() => this.plan().unitPrice * this.quantity());
  readonly discountRate = computed(() => COUPONS[this.couponCode().trim().toUpperCase()] ?? 0);
  readonly discount = computed(() => round2(this.subtotal() * this.discountRate()));
  readonly total = computed(() => round2(this.subtotal() - this.discount()));`,
  },
  {
    title: 'effect con untracked',
    file: 'features/signals/data-access/order-draft.store.ts',
    code: `
    effect(() => {
      const total = this.total();
      untracked(() => {
        this.effectRuns.update((n) => n + 1);
        this.audit.push('effect', \`total = \${total.toFixed(2)}\`);
      });
    });`,
  },
  {
    title: 'Hermanos vía servicio',
    file: 'features/signals/signals.page.ts',
    code: `
  providers: [OrderDraftStore],`,
  },
  {
    title: 'Lectura en el hermano B',
    file: 'features/signals/presentation/order-summary.component.ts',
    code: `
        <dt>Subtotal</dt><dd>{{ eur(store.subtotal()) }}</dd>
        <dt>Descuento</dt><dd>−{{ eur(store.discount()) }}</dd>
        <dt>Total</dt><dd class="fw-semibold">{{ eur(store.total()) }}</dd>`,
  },
];
