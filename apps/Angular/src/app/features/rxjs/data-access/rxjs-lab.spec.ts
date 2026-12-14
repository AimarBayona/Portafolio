import { lastValueFrom } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { flatteningScenario, timelineScale, type Lane, type Strategy } from './flattening-lab';
import { filterCatalog, simulatedSearch, type RequestPhase } from './simulated-catalog.api';

const EMIT_AT = [0, 250, 500, 1400];
const DURATIONS = [700, 700, 700, 700];

function run(strategy: Strategy): Lane[] {
  const scheduler = new TestScheduler((a, b) => expect(a).toEqual(b));
  let last: Lane[] = [];
  scheduler.run(() => {
    flatteningScenario(strategy, EMIT_AT, DURATIONS, () => scheduler.now()).subscribe((lanes) => (last = lanes));
  });
  return last;
}
const summary = (lanes: Lane[]) => lanes.map((l) => [l.status, l.startedAt, l.endedAt]);

describe('flatteningScenario', () => {
  it('switchMap cancela la petición anterior', () => {
    expect(summary(run('switchMap'))).toEqual([
      ['cancelled', 0, 250],
      ['cancelled', 250, 500],
      ['done', 500, 1200],
      ['done', 1400, 2100],
    ]);
  });

  it('mergeMap solapa todas las peticiones', () => {
    expect(run('mergeMap').every((l) => l.status === 'done' && l.startedAt === l.emittedAt)).toBe(true);
  });

  it('concatMap las encola en orden', () => {
    expect(summary(run('concatMap'))).toEqual([
      ['done', 0, 700],
      ['done', 700, 1400],
      ['done', 1400, 2100],
      ['done', 2100, 2800],
    ]);
  });

  it('exhaustMap ignora emisiones mientras hay una activa', () => {
    expect(summary(run('exhaustMap'))).toEqual([
      ['done', 0, 700],
      ['ignored', null, 250],
      ['ignored', null, 500],
      ['done', 1400, 2100],
    ]);
  });

  it('timelineScale cubre el peor caso serial', () => {
    expect(timelineScale(EMIT_AT, DURATIONS)).toBe(2800);
  });
});

describe('simulatedSearch', () => {
  it('filtra por texto, categoría y estabilidad', () => {
    expect(filterCatalog({ term: 'BILLING', category: 'all', onlyStable: false }).map((m) => m.name)).toEqual(['billing-ledger', 'billing-export']);
    expect(filterCatalog({ term: 'billing', category: 'data', onlyStable: true }).map((m) => m.name)).toEqual(['billing-ledger']);
  });

  it('cada suscripción es una petición nueva y respeta la tasa de error', async () => {
    const phases: RequestPhase[] = [];
    const hooks = { random: () => 0.5, onEvent: (_: number, p: RequestPhase) => phases.push(p) };
    const query = { term: 'data', category: 'all' as const, onlyStable: false };
    await expect(lastValueFrom(simulatedSearch(query, { latencyMs: 0, errorRate: 0.4 }, hooks))).resolves.toHaveLength(1);
    await expect(lastValueFrom(simulatedSearch(query, { latencyMs: 0, errorRate: 0.6 }, hooks))).rejects.toThrow(/Fallo simulado/);
    expect(phases).toEqual(['start', 'success', 'start', 'error']);
  });

  it('informa de la cancelación si se desuscribe antes de responder', () => {
    const phases: RequestPhase[] = [];
    const sub = simulatedSearch({ term: '', category: 'all', onlyStable: false }, { latencyMs: 1000, errorRate: 0 }, { onEvent: (_, p) => phases.push(p) }).subscribe();
    sub.unsubscribe();
    expect(phases).toEqual(['start', 'cancel']);
  });
});
