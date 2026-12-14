import { TestBed } from '@angular/core/testing';
import { CatalogSearchFlow, DEBOUNCE_MS } from './catalog-search.flow';

describe('CatalogSearchFlow', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function setup(random: () => number) {
    TestBed.configureTestingModule({ providers: [CatalogSearchFlow] });
    const flow = TestBed.inject(CatalogSearchFlow);
    flow.apiHooks = { random };
    flow.config$.next({ latencyMs: 100, errorRate: 0.5 });
    flow.connect();
    return flow;
  }

  it('debounce + distinct: varias pulsaciones producen una sola petición', () => {
    const flow = setup(() => 0.9);
    vi.advanceTimersByTime(150);
    flow.input('b');
    flow.input('bi');
    flow.input('bill');
    vi.advanceTimersByTime(DEBOUNCE_MS + 150);
    const kinds = flow.log.entries().map((e) => e.kind);
    expect(kinds.filter((k) => k === 'debounce')).toHaveLength(1);
    expect(flow.state()).toMatchObject({ status: 'ready' });
    expect(flow.state().results.map((m) => m.name)).toEqual(['billing-ledger', 'billing-export']);
  });

  it('reintenta y termina en estado de error controlado', () => {
    const flow = setup(() => 0.1);
    vi.advanceTimersByTime(100 + 2 * (250 + 100) + 10);
    const kinds = flow.log.entries().map((e) => e.kind);
    expect(kinds.filter((k) => k === 'retry')).toHaveLength(2);
    expect(kinds.filter((k) => k === 'error')).toHaveLength(3);
    expect(flow.state().status).toBe('error');
  });

  it('switchMap cancela la petición en curso al cambiar un filtro', () => {
    const flow = setup(() => 0.9);
    vi.advanceTimersByTime(50);
    flow.category$.next('ui');
    vi.advanceTimersByTime(200);
    expect(flow.log.entries().some((e) => e.kind === 'cancel')).toBe(true);
    expect(flow.state().results.every((m) => m.category === 'ui')).toBe(true);
  });
});
