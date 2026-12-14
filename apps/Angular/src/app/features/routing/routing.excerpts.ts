import type { CodeExcerpt } from '../../shared/lab/code-excerpt';

/** Copias literales; `code-excerpts.spec.ts` comprueba que siguen presentes en cada archivo. */
export const ROUTING_EXCERPTS: readonly CodeExcerpt[] = [
  {
    title: 'Configuración de rutas',
    file: 'features/routing/routing.routes.ts',
    code: `
      { path: 'reports', canActivate: [requirePermission('reports:read')], loadComponent: () => import('./presentation/reports.view') },
      { path: 'admin', canMatch: [adminMatch], loadComponent: () => import('./presentation/admin.view') },
      { path: 'admin', loadComponent: () => import('./presentation/restricted.view') },
      { path: 'projects/:id', resolve: { project: projectResolver }, loadComponent: () => import('./presentation/project-detail.view') },`,
  },
  {
    title: 'canActivate con UrlTree',
    file: 'features/routing/data-access/access-policy.ts',
    code: `
export function requirePermission(permission: Permission): CanActivateFn {
  return () => {
    const session = inject(SimulatedSession);
    const allowed = session.can(permission);
    inject(NavigationAudit).log.push('guard', \`canActivate(\${permission}) con rol \${session.role()}: \${allowed ? 'permitido' : 'redirige'}\`);
    return allowed || inject(Router).createUrlTree(['/routing'], { queryParams: { denied: permission } });
  };
}`,
  },
  {
    title: 'Resolver con error tipado',
    file: 'features/routing/data-access/project-directory.ts',
    code: `
  return inject(ProjectDirectory)
    .fetch(id)
    .pipe(
      map((project): ProjectResult => ({ ok: true, project })),
      catchError((error: unknown) => of<ProjectResult>({ ok: false, id, message: error instanceof Error ? error.message : 'Error desconocido' })),`,
  },
  {
    title: 'Dato resuelto como input',
    file: 'features/routing/presentation/project-detail.view.ts',
    code: `
export default class ProjectDetailView {
  readonly project = input.required<ProjectResult>();
}`,
  },
  {
    title: 'Eventos del router',
    file: 'features/routing/routing.page.ts',
    code: `
    this.router.events.pipe(takeUntilDestroyed()).subscribe((e) => {
      if (e.type === EventType.ResolveStart) this.resolving.set(true);`,
  },
];
