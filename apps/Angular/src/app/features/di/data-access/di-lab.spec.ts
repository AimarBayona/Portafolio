import { Component, Injector, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  AuditTrail,
  FLAT_PROMO,
  PRICING_CONFIG,
  PRICING_POLICY,
  ScopedCounter,
  TaxCalculator,
  pricingProviders,
  provideBillingDomain,
} from './di-lab';

@Component({ selector: 'app-probe', providers: [ScopedCounter], template: '' })
class Probe {
  readonly root = inject(AuditTrail);
  readonly scoped = inject(ScopedCounter);
}

describe('DI lab', () => {
  it('root comparte instancia; providers de componente crean una por componente', () => {
    const a = TestBed.createComponent(Probe).componentInstance;
    const b = TestBed.createComponent(Probe).componentInstance;
    expect(a.root).toBe(b.root);
    expect(a.scoped).not.toBe(b.scoped);
    expect(a.scoped.id).not.toBe(b.scoped.id);
  });

  it('el token con factory resuelve una política por defecto sin providers', () => {
    expect(TestBed.inject(PRICING_POLICY).quote(100)).toBe(100);
  });

  it('cada injector hijo aplica useClass / useValue / useFactory', () => {
    const parent = TestBed.inject(Injector);
    const resolve = (kind: Parameters<typeof pricingProviders>[0]) =>
      Injector.create({ providers: pricingProviders(kind), parent }).get(PRICING_POLICY);

    expect(resolve('useClass').quote(100)).toBe(90);
    expect(resolve('useValue')).toBe(FLAT_PROMO);
    expect(resolve('useValue')).toBe(resolve('useValue'));
    expect(resolve('useClass')).not.toBe(resolve('useClass'));
    expect(resolve('useFactory').quote(100)).toBe(115);
    expect(resolve('token-factory')).toBe(TestBed.inject(PRICING_POLICY));
  });

  it('useFactory respeta la configuración inyectada', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PRICING_CONFIG, useValue: { surge: 2 } }] });
    const child = Injector.create({ providers: pricingProviders('useFactory'), parent: TestBed.inject(Injector) });
    expect(child.get(PRICING_POLICY).quote(50)).toBe(100);
  });

  it('el dominio de facturación aplica la región configurada', () => {
    TestBed.configureTestingModule({ providers: provideBillingDomain('LATAM') });
    const tax = TestBed.inject(TaxCalculator);
    expect(tax.region).toBe('LATAM');
    expect(tax.withTax(100)).toBe(116);
  });
});
