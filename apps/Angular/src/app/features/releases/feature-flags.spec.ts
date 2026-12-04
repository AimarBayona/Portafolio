import { TestBed } from '@angular/core/testing';
import { provideRouter, UrlTree, type Route, type UrlSegment } from '@angular/router';
import { FeatureFlags, releaseAdminGuard } from './feature-flags';

describe('releaseAdminGuard', () => {
  const run = () => TestBed.runInInjectionContext(() => releaseAdminGuard({} as Route, [] as UrlSegment[], undefined as never));

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it('redirige a /cases?locked=admin con la flag apagada', () => {
    const result = run();
    expect(result).toBeInstanceOf(UrlTree);
    expect(String(result)).toBe('/cases?locked=admin');
  });

  it('permite la ruta con la flag activa', () => {
    TestBed.inject(FeatureFlags).toggleReleaseAdmin();
    expect(run()).toBe(true);
  });
});
