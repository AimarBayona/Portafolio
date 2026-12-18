import { defer, distinctUntilChanged, interval, scan, startWith, type Observable } from 'rxjs';

export const SERVICES = ['checkout', 'catalog', 'identity', 'billing'] as const;
export type Service = (typeof SERVICES)[number];
export const DEPLOY_STATUSES = ['success', 'failed', 'rolled-back'] as const;
export type DeployStatus = (typeof DEPLOY_STATUSES)[number];

export type DeployEvent = { id: number; service: Service; status: DeployStatus; durationSec: number };
export type DashboardFilters = { service: Service | 'all'; window: number; statuses: readonly DeployStatus[] };
export type ServiceRow = { service: Service; total: number; failed: number; failureRate: number };
export type Summary = {
  total: number;
  failed: number;
  failureRate: number;
  p50: number;
  p95: number;
  perService: ServiceRow[];
  recent: DeployEvent[];
};

export const BUFFER_SIZE = 60;

/** PRNG determinista (mulberry32): mismos datos iniciales en prerender y en navegador. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateEvent(id: number, random: () => number): DeployEvent {
  const service = SERVICES[Math.floor(random() * SERVICES.length)];
  const roll = random();
  // billing falla más a menudo: da algo que comparar en el gráfico.
  const failBias = service === 'billing' ? 0.25 : 0.1;
  const status: DeployStatus = roll < failBias ? 'failed' : roll < failBias + 0.05 ? 'rolled-back' : 'success';
  return { id, service, status, durationSec: Math.round(40 + random() * 260) };
}

export function percentile(values: readonly number[], p: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[index];
}

const rate = (part: number, total: number) => (total ? Math.round((part / total) * 1000) / 10 : 0);

/** Agregación pura: ventana (últimos N) → filtros → KPIs, percentiles y desglose por servicio. */
export function summarize(events: readonly DeployEvent[], filters: DashboardFilters): Summary {
  const windowed = events.slice(-filters.window);
  const visible = windowed.filter((e) => (filters.service === 'all' || e.service === filters.service) && filters.statuses.includes(e.status));
  const failed = visible.filter((e) => e.status !== 'success').length;
  const durations = visible.map((e) => e.durationSec);
  const perService = SERVICES.map((service) => {
    const rows = visible.filter((e) => e.service === service);
    const bad = rows.filter((e) => e.status !== 'success').length;
    return { service, total: rows.length, failed: bad, failureRate: rate(bad, rows.length) };
  });
  return {
    total: visible.length,
    failed,
    failureRate: rate(failed, visible.length),
    p50: percentile(durations, 50),
    p95: percentile(durations, 95),
    perService,
    recent: visible.slice(-8).reverse(),
  };
}

/**
 * Flujo SIMULADO de despliegues: 24 eventos iniciales y uno nuevo cada `periodMs`.
 * Buffer acotado a BUFFER_SIZE. `accept` permite pausar sin cortar la suscripción.
 */
export function deployStream(periodMs = 1500, random = seededRandom(42), accept: () => boolean = () => true): Observable<DeployEvent[]> {
  return defer(() => {
    const seed = Array.from({ length: 24 }, (_, i) => generateEvent(i + 1, random));
    let nextId = seed.length;
    return interval(periodMs).pipe(
      scan((list, _tick) => (accept() ? [...list, generateEvent(++nextId, random)].slice(-BUFFER_SIZE) : list), seed),
      startWith(seed),
      // En pausa scan devuelve la misma referencia: no se re-emite (ni se recalcula el resumen).
      distinctUntilChanged(),
    );
  });
}
