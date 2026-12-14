import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  BehaviorSubject,
  Subject,
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  retry,
  startWith,
  switchMap,
  tap,
  timer,
  type Observable,
} from 'rxjs';
import { EventLog } from '../../../shared/lab/event-log';
import { simulatedSearch, type ApiConfig, type CatalogModule, type Category, type RequestHooks } from './simulated-catalog.api';

export type FlowStage = 'input' | 'debounce' | 'distinct' | 'combine' | 'request' | 'cancel' | 'retry' | 'success' | 'error';
export const FLOW_STAGES: readonly FlowStage[] = ['input', 'debounce', 'distinct', 'combine', 'request', 'cancel', 'retry', 'success', 'error'];

export type SearchState =
  | { status: 'loading'; results: CatalogModule[] }
  | { status: 'ready'; results: CatalogModule[] }
  | { status: 'error'; results: CatalogModule[]; message: string };

export const DEBOUNCE_MS = 300;
export const MAX_RETRIES = 2;

/**
 * Flujo de búsqueda inspeccionable. Las entradas son Subjects/BehaviorSubjects; la salida
 * es un signal de estado. Cada etapa escribe en el registro con su marca de tiempo.
 */
@Injectable()
export class CatalogSearchFlow {
  private readonly destroyRef = inject(DestroyRef);
  private readonly term$ = new Subject<string>();
  private readonly retry$ = new Subject<void>();

  readonly config$ = new BehaviorSubject<ApiConfig>({ latencyMs: 600, errorRate: 0.2 });
  readonly category$ = new BehaviorSubject<Category | 'all'>('all');
  readonly onlyStable$ = new BehaviorSubject(false);

  readonly log = new EventLog<FlowStage>(80);
  readonly state = signal<SearchState>({ status: 'loading', results: [] });
  private connected = false;

  /** Hooks de la API (inyectables en tests para fijar el azar). */
  apiHooks: RequestHooks = {};

  input(term: string): void {
    this.log.push('input', JSON.stringify(term));
    this.term$.next(term);
  }

  retryNow(): void {
    this.retry$.next();
  }

  /** Arranca el flujo (sólo en navegador; en SSR la página no lo llama). */
  connect(): void {
    if (this.connected) return;
    this.connected = true;
    this.pipeline().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((state) => this.state.set(state));
  }

  private pipeline(): Observable<SearchState> {
    const term$ = this.term$.pipe(
      debounceTime(DEBOUNCE_MS),
      tap((t) => this.log.push('debounce', JSON.stringify(t))),
      map((t) => t.trim().toLowerCase()),
      distinctUntilChanged(),
      tap((t) => this.log.push('distinct', JSON.stringify(t))),
      startWith(''),
    );

    return combineLatest([term$, this.category$, this.onlyStable$, this.retry$.pipe(startWith(undefined))]).pipe(
      map(([term, category, onlyStable]) => ({ term, category, onlyStable })),
      tap((q) => this.log.push('combine', `${JSON.stringify(q.term)} · ${q.category} · estables=${q.onlyStable}`)),
      switchMap((query) => {
        const previous = this.state().results;
        this.state.set({ status: 'loading', results: previous });
        return simulatedSearch(query, this.config$.value, { ...this.apiHooks, onEvent: (id, phase) => this.onRequest(id, phase) }).pipe(
          retry({
            count: MAX_RETRIES,
            delay: (_error, attempt) => {
              this.log.push('retry', `reintento ${attempt}/${MAX_RETRIES} en 250 ms`);
              return timer(250);
            },
          }),
          map((results): SearchState => ({ status: 'ready', results })),
          catchError((error: unknown) =>
            of<SearchState>({ status: 'error', results: previous, message: error instanceof Error ? error.message : 'Error desconocido' }),
          ),
        );
      }),
    );
  }

  private onRequest(id: number, phase: 'start' | 'success' | 'error' | 'cancel'): void {
    const stage: FlowStage = phase === 'start' ? 'request' : phase;
    this.log.push(stage, `#${id}`);
  }
}
