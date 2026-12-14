import type { CodeExcerpt } from '../../shared/lab/code-excerpt';

/** Copias literales; `code-excerpts.spec.ts` comprueba que siguen presentes en cada archivo. */
export const DASHBOARD_EXCERPTS: readonly CodeExcerpt[] = [
  {
    title: 'Interop signals ↔ RxJS',
    file: 'features/dashboard/dashboard.page.ts',
    code: `
  protected readonly summary = toSignal(
    combineLatest([this.events$, toObservable(this.filters)]).pipe(
      map(([events, filters]) => summarize(events, filters)),
      tap(() => this.emissions.update((n) => n + 1)),
    ),
    { initialValue: summarize([], { service: 'all', window: 30, statuses: DEPLOY_STATUSES }) },
  );`,
  },
  {
    title: 'Flujo sólo en navegador',
    file: 'features/dashboard/dashboard.page.ts',
    code: `
  private readonly events$ = (isPlatformBrowser(inject(PLATFORM_ID))
    ? deployStream(1500, undefined, () => !this.paused())
    : deployStream().pipe(take(1))
  ).pipe(shareReplay({ bufferSize: 1, refCount: true }));`,
  },
  {
    title: 'Límite de error del widget',
    file: 'features/dashboard/dashboard.page.ts',
    code: `
  protected readonly widget = computed<WidgetState>(() => {
    try {
      if (this.widgetFault()) throw new Error('Fallo provocado en el widget «por servicio»');
      return { ok: true, rows: this.summary().perService };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error : new Error(String(error)) };
    }
  });`,
  },
  {
    title: 'ErrorHandler global',
    file: 'core/frame-error-handler.ts',
    code: `
  handleError(error: unknown): void {
    console.error(error);
    this.host.reportError(error, false);
  }`,
  },
  {
    title: 'Agregación pura',
    file: 'features/dashboard/data-access/deploy-metrics.ts',
    code: `
export function summarize(events: readonly DeployEvent[], filters: DashboardFilters): Summary {
  const windowed = events.slice(-filters.window);
  const visible = windowed.filter((e) => (filters.service === 'all' || e.service === filters.service) && filters.statuses.includes(e.status));`,
  },
];
