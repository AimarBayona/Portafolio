import { TestBed } from '@angular/core/testing';
import { OrderDraftStore } from './order-draft.store';

describe('OrderDraftStore', () => {
  function setup() {
    TestBed.configureTestingModule({ providers: [OrderDraftStore] });
    return TestBed.inject(OrderDraftStore);
  }

  it('deriva subtotal, descuento y total', () => {
    const store = setup();
    expect(store.quantity()).toBe(5);
    expect(store.total()).toBe(145);
    store.couponCode.set(' lab10 ');
    expect(store.discountRate()).toBe(0.1);
    expect(store.discount()).toBe(14.5);
    expect(store.total()).toBe(130.5);
  });

  it('linkedSignal es editable y se ajusta al rango del nuevo plan', () => {
    const store = setup();
    store.setQuantity(40);
    expect(store.quantity()).toBe(40);
    store.planId.set('starter');
    expect(store.quantity()).toBe(10);
    store.planId.set('scale');
    expect(store.quantity()).toBe(20);
    store.setQuantity(Number.NaN);
    expect(store.quantity()).toBe(20);
  });

  it('el efecto de auditoría se ejecuta sólo cuando cambia el total', () => {
    const store = setup();
    TestBed.tick();
    expect(store.effectRuns()).toBe(1);
    store.couponCode.set('NOEXISTE');
    TestBed.tick();
    expect(store.effectRuns()).toBe(1);
    store.setQuantity(6);
    TestBed.tick();
    expect(store.effectRuns()).toBe(2);
    expect(store.auditEntries()[0].detail).toBe('total = 174.00');
  });

  it('el grafo expone dependencias y valores actuales', () => {
    const store = setup();
    const total = store.graph().find((n) => n.id === 'total');
    expect(total).toEqual({ id: 'total', kind: 'computed', deps: ['subtotal', 'discount'], value: '145.00' });
  });
});
