import type { CodeExcerpt } from '../../shared/lab/code-excerpt';

/** Copias literales; `code-excerpts.spec.ts` comprueba que siguen presentes en cada archivo. */
export const DI_EXCERPTS: readonly CodeExcerpt[] = [
  {
    title: 'InjectionToken con factory',
    file: 'features/di/data-access/di-lab.ts',
    code: `
export const PRICING_POLICY = new InjectionToken<PricingPolicy>('PRICING_POLICY', {
  providedIn: 'root',
  factory: () => new StandardPricing(),
});`,
  },
  {
    title: 'useClass · useValue · useFactory',
    file: 'features/di/data-access/di-lab.ts',
    code: `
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
}`,
  },
  {
    title: 'Injector hijo recreado',
    file: 'features/di/di.page.ts',
    code: `
  protected readonly childInjector = computed(() => {
    this.generation();
    return Injector.create({ providers: pricingProviders(this.kind()), parent: this.injector, name: \`pricing-\${this.kind()}\` });
  });`,
  },
  {
    title: 'Consumidor recreado',
    file: 'features/di/di.page.ts',
    code: `
    effect((onCleanup) => {
      const injector = this.childInjector();
      const host = this.quoteHost();
      host.clear();
      host.createComponent(PricingQuoteComponent, { injector });
      // Al cambiar de injector (o destruir la página) se destruye el anterior y sus servicios.
      onCleanup(() => {
        host.clear();
        injector.destroy();
      });
    });`,
  },
  {
    title: 'Scope de componente',
    file: 'features/di/presentation/scope-probe.component.ts',
    code: `
  selector: 'app-scope-probe',
  providers: [ScopedCounter],`,
  },
  {
    title: 'Scope de dominio (ruta)',
    file: 'features/di/di.routes.ts',
    code: `
    path: '',
    providers: [provideBillingDomain('EU')],`,
  },
];
