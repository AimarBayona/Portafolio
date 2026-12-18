import { TestScheduler } from 'rxjs/testing';
import { DEPLOY_STATUSES, deployStream, generateEvent, percentile, seededRandom, summarize, type DeployEvent } from './deploy-metrics';

const ev = (id: number, service: DeployEvent['service'], status: DeployEvent['status'], durationSec: number): DeployEvent => ({ id, service, status, durationSec });
const ALL = { service: 'all' as const, window: 60, statuses: DEPLOY_STATUSES };

describe('deploy metrics', () => {
  it('seededRandom es determinista', () => {
    const a = seededRandom(7);
    const b = seededRandom(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(generateEvent(1, seededRandom(1))).toEqual(generateEvent(1, seededRandom(1)));
  });

  it('percentile usa el método nearest-rank', () => {
    expect(percentile([], 95)).toBe(0);
    expect(percentile([10, 20, 30, 40], 50)).toBe(20);
    expect(percentile([10, 20, 30, 40], 95)).toBe(40);
  });

  it('summarize aplica ventana, servicio y estados', () => {
    const events = [ev(1, 'billing', 'failed', 100), ev(2, 'billing', 'success', 200), ev(3, 'catalog', 'success', 50), ev(4, 'catalog', 'rolled-back', 70)];
    const all = summarize(events, ALL);
    expect(all).toMatchObject({ total: 4, failed: 2, failureRate: 50 });
    expect(all.perService.find((r) => r.service === 'billing')).toEqual({ service: 'billing', total: 2, failed: 1, failureRate: 50 });
    expect(all.recent[0].id).toBe(4);

    expect(summarize(events, { ...ALL, window: 2 }).total).toBe(2);
    expect(summarize(events, { ...ALL, service: 'catalog' })).toMatchObject({ total: 2, p50: 50, p95: 70 });
    expect(summarize(events, { ...ALL, statuses: ['success'] })).toMatchObject({ total: 2, failed: 0, failureRate: 0 });
  });

  it('deployStream emite la semilla y añade un evento por periodo; en pausa no re-emite', () => {
    const scheduler = new TestScheduler((a, b) => expect(a).toEqual(b));
    let paused = false;
    const sizes: number[] = [];
    scheduler.run(({ flush }) => {
      const sub = deployStream(10, seededRandom(1), () => !paused).subscribe((list) => sizes.push(list.length));
      scheduler.schedule(() => (paused = true), 25);
      scheduler.schedule(() => sub.unsubscribe(), 45);
      flush();
    });
    // Ticks en 10 y 20 añaden eventos; los de 30 y 40 (en pausa) no producen emisión.
    expect(sizes).toEqual([24, 25, 26]);
  });
});
