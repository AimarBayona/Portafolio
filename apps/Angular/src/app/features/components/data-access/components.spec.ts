import { TestBed } from '@angular/core/testing';
import { LifecycleLog } from './lifecycle-log';
import { applyStep } from './stepper-logic';

describe('applyStep', () => {
  it('suma o resta dentro del rango', () => {
    expect(applyStep(2, 1, 0, 5)).toEqual({ value: 3, limit: null });
    expect(applyStep(2, -1, 0, 5)).toEqual({ value: 1, limit: null });
  });

  it('informa del límite en lugar de rebasarlo', () => {
    expect(applyStep(5, 1, 0, 5)).toEqual({ value: 5, limit: 'max' });
    expect(applyStep(0, -1, 0, 5)).toEqual({ value: 0, limit: 'min' });
  });

  it('reajusta un valor fuera de rango tras cambiar el máximo', () => {
    expect(applyStep(8, -1, 0, 5)).toEqual({ value: 5, limit: null });
  });
});

describe('LifecycleLog', () => {
  it('registra hooks y cuenta por tipo', () => {
    TestBed.configureTestingModule({ providers: [LifecycleLog] });
    const log = TestBed.inject(LifecycleLog);
    log.record('constructor');
    log.record('ngOnChanges', 'label');
    log.record('ngOnChanges', 'label');
    expect(log.entries()[0].kind).toBe('ngOnChanges');
    expect(log.counts().ngOnChanges).toBe(2);
    expect(log.counts().ngOnDestroy).toBe(0);
    log.clear();
    expect(log.entries()).toEqual([]);
  });
});
