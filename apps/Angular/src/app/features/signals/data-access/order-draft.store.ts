import { Injectable, computed, effect, linkedSignal, signal, untracked } from '@angular/core';
import { EventLog } from '../../../shared/lab/event-log';

export type Plan = { id: 'starter' | 'team' | 'scale'; name: string; unitPrice: number; minQty: number; maxQty: number };

/** Catálogo ficticio para la demo. */
export const PLANS: readonly Plan[] = [
  { id: 'starter', name: 'Starter', unitPrice: 12, minQty: 1, maxQty: 10 },
  { id: 'team', name: 'Team', unitPrice: 29, minQty: 5, maxQty: 50 },
  { id: 'scale', name: 'Scale', unitPrice: 49, minQty: 20, maxQty: 200 },
];

const COUPONS: Readonly<Record<string, number>> = { LAB10: 0.1, LAB25: 0.25 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)));
const round2 = (value: number) => Math.round(value * 100) / 100;

export type GraphNode = { id: string; kind: 'signal' | 'linkedSignal' | 'computed' | 'effect'; deps: string[]; value: string };

/**
 * Store de un borrador de pedido. Sin `providedIn`: se provee en la página y lo comparten
 * dos componentes hermanos que no se conocen entre sí (ni inputs ni outputs entre ellos).
 */
@Injectable()
export class OrderDraftStore {
  readonly planId = signal<Plan['id']>('team');
  readonly couponCode = signal('');

  readonly plan = computed(() => PLANS.find((p) => p.id === this.planId()) ?? PLANS[0]);

  /** Editable por el usuario, pero se recalcula cuando cambia el plan: conserva el valor anterior ajustado al nuevo rango. */
  readonly quantity = linkedSignal<Plan, number>({
    source: this.plan,
    computation: (plan, previous) => (previous ? clamp(previous.value, plan.minQty, plan.maxQty) : plan.minQty),
  });

  readonly subtotal = computed(() => this.plan().unitPrice * this.quantity());
  readonly discountRate = computed(() => COUPONS[this.couponCode().trim().toUpperCase()] ?? 0);
  readonly discount = computed(() => round2(this.subtotal() * this.discountRate()));
  readonly total = computed(() => round2(this.subtotal() - this.discount()));

  private readonly audit = new EventLog<'effect'>(10);
  readonly auditEntries = this.audit.entries;
  readonly effectRuns = signal(0);

  constructor() {
    // Efecto de auditoría: depende sólo de `total`; las escrituras van en untracked para no crear dependencias.
    effect(() => {
      const total = this.total();
      untracked(() => {
        this.effectRuns.update((n) => n + 1);
        this.audit.push('effect', `total = ${total.toFixed(2)}`);
      });
    });
  }

  setQuantity(value: number): void {
    const plan = this.plan();
    this.quantity.set(clamp(Number.isFinite(value) ? value : plan.minQty, plan.minQty, plan.maxQty));
  }

  /** Grafo de dependencias con los valores actuales (para el inspector). */
  readonly graph = computed<GraphNode[]>(() => [
    { id: 'planId', kind: 'signal', deps: [], value: this.planId() },
    { id: 'couponCode', kind: 'signal', deps: [], value: JSON.stringify(this.couponCode()) },
    { id: 'plan', kind: 'computed', deps: ['planId'], value: this.plan().name },
    { id: 'quantity', kind: 'linkedSignal', deps: ['plan'], value: String(this.quantity()) },
    { id: 'subtotal', kind: 'computed', deps: ['plan', 'quantity'], value: this.subtotal().toFixed(2) },
    { id: 'discountRate', kind: 'computed', deps: ['couponCode'], value: String(this.discountRate()) },
    { id: 'discount', kind: 'computed', deps: ['subtotal', 'discountRate'], value: this.discount().toFixed(2) },
    { id: 'total', kind: 'computed', deps: ['subtotal', 'discount'], value: this.total().toFixed(2) },
    { id: 'auditEffect', kind: 'effect', deps: ['total'], value: `${this.effectRuns()} ejecuciones` },
  ]);
}
