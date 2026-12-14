import { defer, finalize, map, tap, timer, type Observable } from 'rxjs';

export type Category = 'ui' | 'data' | 'infra';
export type CatalogModule = { id: string; name: string; category: Category; stable: boolean };
export type SearchQuery = { term: string; category: Category | 'all'; onlyStable: boolean };
export type ApiConfig = { latencyMs: number; errorRate: number };
export type RequestPhase = 'start' | 'success' | 'error' | 'cancel';
export type RequestHooks = { random?: () => number; onEvent?: (requestId: number, phase: RequestPhase, term: string) => void };

/** Catálogo ficticio usado por la API simulada. */
export const CATALOG: readonly CatalogModule[] = [
  { id: 'm1', name: 'auth-session', category: 'infra', stable: true },
  { id: 'm2', name: 'billing-ledger', category: 'data', stable: true },
  { id: 'm3', name: 'billing-export', category: 'data', stable: false },
  { id: 'm4', name: 'design-tokens', category: 'ui', stable: true },
  { id: 'm5', name: 'data-grid', category: 'ui', stable: true },
  { id: 'm6', name: 'date-picker', category: 'ui', stable: false },
  { id: 'm7', name: 'event-bus', category: 'infra', stable: true },
  { id: 'm8', name: 'feature-flags', category: 'infra', stable: false },
  { id: 'm9', name: 'form-builder', category: 'ui', stable: true },
  { id: 'm10', name: 'audit-log', category: 'data', stable: true },
  { id: 'm11', name: 'search-index', category: 'data', stable: false },
  { id: 'm12', name: 'http-cache', category: 'infra', stable: true },
];

export class SimulatedApiError extends Error {
  constructor(readonly requestId: number) {
    super(`Fallo simulado en la petición #${requestId}`);
    this.name = 'SimulatedApiError';
  }
}

export function filterCatalog({ term, category, onlyStable }: SearchQuery, catalog: readonly CatalogModule[] = CATALOG): CatalogModule[] {
  const q = term.trim().toLowerCase();
  return catalog.filter((m) => (!q || m.name.includes(q)) && (category === 'all' || m.category === category) && (!onlyStable || m.stable));
}

let requestSeq = 0;

/**
 * API simulada: cada suscripción es una petición nueva (defer), con latencia y tasa de error
 * configurables. Informa de inicio, éxito, error y cancelación (unsubscribe antes de responder).
 */
export function simulatedSearch(query: SearchQuery, config: ApiConfig, hooks: RequestHooks = {}): Observable<CatalogModule[]> {
  return defer(() => {
    const requestId = ++requestSeq;
    const random = hooks.random ?? Math.random;
    let settled = false;
    hooks.onEvent?.(requestId, 'start', query.term);
    return timer(config.latencyMs).pipe(
      map(() => {
        if (random() < config.errorRate) throw new SimulatedApiError(requestId);
        return filterCatalog(query);
      }),
      tap({
        next: () => {
          settled = true;
          hooks.onEvent?.(requestId, 'success', query.term);
        },
        error: () => {
          settled = true;
          hooks.onEvent?.(requestId, 'error', query.term);
        },
      }),
      finalize(() => {
        if (!settled) hooks.onEvent?.(requestId, 'cancel', query.term);
      }),
    );
  });
}
