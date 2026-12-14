import type { CodeExcerpt } from '../../shared/lab/code-excerpt';

/** Copias literales; `code-excerpts.spec.ts` comprueba que siguen presentes en cada archivo. */
export const RXJS_EXCERPTS: readonly CodeExcerpt[] = [
  {
    title: 'Pipeline de búsqueda',
    file: 'features/rxjs/data-access/catalog-search.flow.ts',
    code: `
    const term$ = this.term$.pipe(
      debounceTime(DEBOUNCE_MS),
      tap((t) => this.log.push('debounce', JSON.stringify(t))),
      map((t) => t.trim().toLowerCase()),
      distinctUntilChanged(),
      tap((t) => this.log.push('distinct', JSON.stringify(t))),
      startWith(''),
    );

    return combineLatest([term$, this.category$, this.onlyStable$, this.retry$.pipe(startWith(undefined))]).pipe(`,
  },
  {
    title: 'retry + catchError',
    file: 'features/rxjs/data-access/catalog-search.flow.ts',
    code: `
          retry({
            count: MAX_RETRIES,
            delay: (_error, attempt) => {
              this.log.push('retry', \`reintento \${attempt}/\${MAX_RETRIES} en 250 ms\`);
              return timer(250);
            },
          }),
          map((results): SearchState => ({ status: 'ready', results })),
          catchError((error: unknown) =>
            of<SearchState>({ status: 'error', results: previous, message: error instanceof Error ? error.message : 'Error desconocido' }),
          ),`,
  },
  {
    title: 'Ciclo de vida de la suscripción',
    file: 'features/rxjs/data-access/catalog-search.flow.ts',
    code: `
    this.pipeline().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((state) => this.state.set(state));`,
  },
  {
    title: 'API simulada (cancelación)',
    file: 'features/rxjs/data-access/simulated-catalog.api.ts',
    code: `
      finalize(() => {
        if (!settled) hooks.onEvent?.(requestId, 'cancel', query.term);
      }),`,
  },
  {
    title: 'Estrategias de aplanado',
    file: 'features/rxjs/data-access/flattening-lab.ts',
    code: `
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
}`,
  },
];
