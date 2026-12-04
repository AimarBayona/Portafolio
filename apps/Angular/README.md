# @portfolio/angular — Enterprise Architecture

Laboratorio Angular 22 (standalone, zoneless, signals) + Bootstrap 5.3 modular + tokens compartidos. Puerto dev: **3004**. Embebido en `/lab/angular`.

## Estructura por dominio

```
src/app/
├── core/                # HostBridge (DI + signals), ErrorHandler propio, interceptor + log de peticiones
├── shared/ui/           # CaseStudyComponent
└── features/
    ├── overview/  architecture/
    └── releases/        # dominio de ejemplo cargado en diferido
        ├── data/        # modelo, API (HttpClient), store con signals, validadores
        ├── feature-flags.ts  # FeatureFlags + guard canMatch
        └── release-board / release-form (Reactive Forms) / release-admin
```

Demuestra: componentes standalone, `input()`/`output()`, signals y `computed`, RxJS en la capa de datos, interceptor funcional, guard `canMatch`, rutas lazy con `withComponentInputBinding`, Reactive Forms con validadores propios, SSR/prerender (3 rutas) e hidratación con event replay.

Configuración relevante (`angular.json`): `define.PORTFOLIO_HOST_ORIGIN`, cabecera `frame-ancestors` en `serve`, presupuesto inicial 500 kB (actual ≈ 475 kB), configuración `e2e` para puertos alternativos.

```bash
pnpm --filter @portfolio/angular dev | build | lint | test   # test: Vitest (10 specs)
```
