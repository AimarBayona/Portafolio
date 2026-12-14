import { TestBed } from '@angular/core/testing';
import { UrlTree, convertToParamMap, provideRouter, type ActivatedRouteSnapshot, type Route, type RouterStateSnapshot, type UrlSegment } from '@angular/router';
import { firstValueFrom, type Observable } from 'rxjs';
import { NavigationAudit, ROLE_PERMISSIONS, SimulatedSession, adminMatch, requirePermission } from './access-policy';
import { ProjectDirectory, projectResolver, type ProjectResult } from './project-directory';

describe('guards de routing', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  const activate = () =>
    TestBed.runInInjectionContext(() => requirePermission('reports:read')({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));
  const match = () => TestBed.runInInjectionContext(() => adminMatch({} as Route, [] as UrlSegment[], undefined as never));

  it('los permisos derivan del rol', () => {
    expect(ROLE_PERMISSIONS.guest).toEqual([]);
    const session = TestBed.inject(SimulatedSession);
    session.role.set('analyst');
    expect(session.can('reports:read')).toBe(true);
    expect(session.can('admin:access')).toBe(false);
  });

  it('canActivate redirige con UrlTree si falta el permiso y lo registra', () => {
    const result = activate();
    expect(result).toBeInstanceOf(UrlTree);
    expect(String(result)).toBe('/routing?denied=reports:read');
    TestBed.inject(SimulatedSession).role.set('analyst');
    expect(activate()).toBe(true);
    expect(TestBed.inject(NavigationAudit).log.entries()[0].detail).toContain('permitido');
  });

  it('canMatch sólo coincide para admin', () => {
    expect(match()).toBe(false);
    TestBed.inject(SimulatedSession).role.set('admin');
    expect(match()).toBe(true);
  });
});

describe('projectResolver', () => {
  async function resolve(id: string): Promise<ProjectResult> {
    TestBed.inject(ProjectDirectory).latencyMs = 0;
    const route = { paramMap: convertToParamMap({ id }) } as ActivatedRouteSnapshot;
    const result = TestBed.runInInjectionContext(() => projectResolver(route, {} as RouterStateSnapshot));
    return firstValueFrom(result as Observable<ProjectResult>);
  }

  it('devuelve el proyecto existente', async () => {
    await expect(resolve('p-101')).resolves.toMatchObject({ ok: true, project: { name: 'Portal de proveedores' } });
  });

  it('convierte 404 y 500 en resultados de error tipados', async () => {
    await expect(resolve('p-404')).resolves.toEqual({ ok: false, id: 'p-404', message: 'El proyecto p-404 no existe (404).' });
    await expect(resolve('p-500')).resolves.toMatchObject({ ok: false, message: expect.stringContaining('500') });
  });
});
