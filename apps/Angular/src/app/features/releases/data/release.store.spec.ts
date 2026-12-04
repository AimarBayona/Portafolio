import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ReleaseApi } from './release.api';
import type { Release } from './release.model';
import { ReleaseStore } from './release.store';

const SAMPLE: Release[] = [
  { id: '1', service: 'portal', version: '1.0.0', environment: 'prod', status: 'released', teams: ['QA'] },
  { id: '2', service: 'api', version: '2.1.0', environment: 'qa', status: 'blocked', teams: ['Backend'] },
];

describe('ReleaseStore', () => {
  function setup(api: Partial<ReleaseApi>) {
    TestBed.configureTestingModule({ providers: [{ provide: ReleaseApi, useValue: api }] });
    return TestBed.inject(ReleaseStore);
  }

  it('carga, filtra por texto y entorno y deriva el resumen', () => {
    const store = setup({ list: () => of(SAMPLE) });
    store.load();
    expect(store.state()).toBe('ready');
    expect(store.filtered()).toHaveLength(2);

    store.environment.set('qa');
    expect(store.filtered().map((r) => r.id)).toEqual(['2']);
    expect(store.byStatus().blocked).toBe(1);

    store.environment.set('all');
    store.query.set('port');
    expect(store.filtered().map((r) => r.id)).toEqual(['1']);
  });

  it('expone estado de error si la API falla', () => {
    const store = setup({ list: () => throwError(() => new Error('500')) });
    store.load();
    expect(store.state()).toBe('error');
  });

  it('añade releases de forma inmutable y detecta duplicados', () => {
    const store = setup({ list: () => of(SAMPLE) });
    store.load();
    const before = store.all();
    store.add({ service: 'nuevo', version: '0.1.0', environment: 'dev', status: 'planned', teams: ['Frontend'] });
    expect(store.all()).not.toBe(before);
    expect(store.all()).toHaveLength(3);
    expect(store.isDuplicate('portal', '1.0.0')).toBe(true);
    expect(store.isDuplicate('portal', '9.9.9')).toBe(false);
  });
});
