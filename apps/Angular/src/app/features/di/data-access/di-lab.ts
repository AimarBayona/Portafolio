import { Injectable, InjectionToken, computed, inject, signal, type Provider } from '@angular/core';

let sequence = 0;
/** Identificador legible por instancia: prueba visual de cuántas instancias crea cada scope. */
export const nextInstanceId = (scope: string): string => `${scope}#${++sequence}`;

/* ── Scope raíz ─────────────────────────────────────────────────────────── */

/** Singleton de aplicación: todas las peticiones reciben la misma instancia. */
@Injectable({ providedIn: 'root' })
export class AuditTrail {
  readonly id = nextInstanceId('root');
  private readonly events = signal<string[]>([]);
  readonly last = computed(() => this.events()[0] ?? '—');
  readonly size = computed(() => this.events().length);

  record(event: string): void {
    this.events.update((list) => [event, ...list].slice(0, 20));
  }
}

/* ── Scope de componente ───────────────────────────────────────────────── */

/** Sin `providedIn`: cada componente que lo declare en `providers` obtiene su propia instancia. */
@Injectable()
export class ScopedCounter {
  readonly id = nextInstanceId('component');
  readonly value = signal(0);

  increment(): void {
    this.value.update((v) => v + 1);
  }
}

/* ── Scope de dominio (injector de ruta) ───────────────────────────────── */

export type BillingRegion = 'EU' | 'LATAM';
export const BILLING_REGION = new InjectionToken<BillingRegion>('BILLING_REGION');

/** Servicio del dominio «facturación»: depende de la región configurada para ese dominio. */
@Injectable()
export class TaxCalculator {
  readonly id = nextInstanceId('domain');
  readonly region = inject(BILLING_REGION);
  readonly rate = this.region === 'EU' ? 0.21 : 0.16;
  readonly ratePercent = Math.round(this.rate * 100);

  withTax(amount: number): number {
    return Math.round(amount * (1 + this.rate) * 100) / 100;
  }
}

/** Providers del dominio. Se registran en la ruta (`Route.providers`): crean un EnvironmentInjector propio. */
export function provideBillingDomain(region: BillingRegion): Provider[] {
  return [{ provide: BILLING_REGION, useValue: region }, TaxCalculator];
}

/* ── Estrategia intercambiable por token ───────────────────────────────── */

export interface PricingPolicy {
  readonly id: string;
  readonly label: string;
  quote(base: number): number;
}

export class StandardPricing implements PricingPolicy {
  readonly id = nextInstanceId('factory-token');
  readonly label = 'StandardPricing (factory del token)';
  quote(base: number): number {
    return base;
  }
}

export class VolumePricing implements PricingPolicy {
  readonly id = nextInstanceId('useClass');
  readonly label = 'VolumePricing (useClass)';
  quote(base: number): number {
    return Math.round(base * 0.9 * 100) / 100;
  }
}

export class SurgePricing implements PricingPolicy {
  readonly id = nextInstanceId('useFactory');
  readonly label: string;
  constructor(private readonly multiplier: number) {
    this.label = `SurgePricing ×${multiplier} (useFactory)`;
  }
  quote(base: number): number {
    return Math.round(base * this.multiplier * 100) / 100;
  }
}

/** Objeto constante: con useValue se reutiliza siempre la misma instancia. */
export const FLAT_PROMO: PricingPolicy = {
  id: nextInstanceId('useValue'),
  label: 'Promo fija −20 (useValue)',
  quote: (base) => Math.max(0, base - 20),
};

/** Configuración con valor por defecto en root; useFactory la lee con inject(). */
export const PRICING_CONFIG = new InjectionToken<{ surge: number }>('PRICING_CONFIG', {
  providedIn: 'root',
  factory: () => ({ surge: 1.15 }),
});

/** Token con factory: si nadie lo provee, root crea una StandardPricing bajo demanda. */
export const PRICING_POLICY = new InjectionToken<PricingPolicy>('PRICING_POLICY', {
  providedIn: 'root',
  factory: () => new StandardPricing(),
});

export const PROVIDER_KINDS = ['token-factory', 'useClass', 'useValue', 'useFactory'] as const;
export type ProviderKind = (typeof PROVIDER_KINDS)[number];

/** Providers que sobrescriben PRICING_POLICY en un injector hijo. */
export function pricingProviders(kind: ProviderKind): Provider[] {
  switch (kind) {
    case 'token-factory':
      return [];
    case 'useClass':
      return [{ provide: PRICING_POLICY, useClass: VolumePricing }];
    case 'useValue':
      return [{ provide: PRICING_POLICY, useValue: FLAT_PROMO }];
    case 'useFactory':
      return [{ provide: PRICING_POLICY, useFactory: () => new SurgePricing(inject(PRICING_CONFIG).surge) }];
  }
}
