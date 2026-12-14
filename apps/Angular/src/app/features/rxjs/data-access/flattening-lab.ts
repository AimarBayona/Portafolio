import {
  Observable,
  asyncScheduler,
  concatMap,
  defer,
  exhaustMap,
  finalize,
  map,
  merge,
  mergeMap,
  switchMap,
  tap,
  timer,
  type OperatorFunction,
} from 'rxjs';

export const STRATEGIES = ['switchMap', 'mergeMap', 'concatMap', 'exhaustMap'] as const;
export type Strategy = (typeof STRATEGIES)[number];

export type LaneStatus = 'waiting' | 'active' | 'done' | 'cancelled' | 'ignored';
export type Lane = { id: number; emittedAt: number; startedAt: number | null; endedAt: number | null; durationMs: number; status: LaneStatus };

/** Mismo `project`, distinto operador de aplanado. */
export function flatten<T, R>(strategy: Strategy, project: (value: T) => Observable<R>): OperatorFunction<T, R> {
  switch (strategy) {
    case 'switchMap':
      return switchMap(project);
    case 'mergeMap':
      return mergeMap(project);
    case 'concatMap':
      return concatMap(project);
    case 'exhaustMap':
      return exhaustMap(project);
  }
}

/** Escala común para comparar estrategias en el mismo eje (peor caso: concatMap). */
export function timelineScale(emitAt: readonly number[], durations: readonly number[]): number {
  const serial = durations.reduce((end, d, i) => Math.max(end, emitAt[i]) + d, 0);
  return Math.max(serial, ...emitAt.map((at, i) => at + durations[i]));
}

/**
 * Emite peticiones en `emitAt` (ms) y las aplana con la estrategia indicada. Cada cambio de
 * estado produce una instantánea de los carriles: cuándo se emitió, si arrancó, si terminó,
 * si se canceló (switchMap), se encoló (concatMap) o se ignoró (exhaustMap).
 */
export function flatteningScenario(
  strategy: Strategy,
  emitAt: readonly number[],
  durations: readonly number[],
  now: () => number = () => asyncScheduler.now(),
): Observable<Lane[]> {
  return new Observable<Lane[]>((subscriber) => {
    const t0 = now();
    const elapsed = () => Math.round(now() - t0);
    const lanes: Lane[] = emitAt.map((at, i) => ({ id: i + 1, emittedAt: at, startedAt: null, endedAt: null, durationMs: durations[i], status: 'waiting' }));
    const emit = () => subscriber.next(lanes.map((l) => ({ ...l })));

    const request = (i: number) =>
      defer(() => {
        lanes[i] = { ...lanes[i], status: 'active', startedAt: elapsed() };
        emit();
        return timer(durations[i]).pipe(
          tap(() => {
            lanes[i] = { ...lanes[i], status: 'done', endedAt: elapsed() };
            emit();
          }),
          // Desuscrito sin haber respondido: cancelada (switchMap o destrucción de la vista).
          finalize(() => {
            if (lanes[i].status !== 'active') return;
            lanes[i] = { ...lanes[i], status: 'cancelled', endedAt: elapsed() };
            emit();
          }),
        );
      });

    emit();
    const subscription = merge(...emitAt.map((at, i) => timer(at).pipe(map(() => i))))
      .pipe(
        tap((i) => {
          // exhaustMap descarta la emisión si hay una petición en curso: se marca en el momento.
          if (strategy === 'exhaustMap' && lanes.some((l) => l.status === 'active')) lanes[i] = { ...lanes[i], status: 'ignored', endedAt: elapsed() };
          emit();
        }),
        flatten(strategy, request),
      )
      .subscribe({ complete: () => subscriber.complete(), error: (e: unknown) => subscriber.error(e) });

    return () => subscription.unsubscribe();
  });
}
