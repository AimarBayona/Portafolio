# Portfolio Engineering — Aimar Bayona

Portafolio profesional construido como producto: un **host Next.js 16** que orquesta **cuatro microfrontends** (React 19, Angular 22, Vue 3, Svelte 5) integrados por **iframes + postMessage tipado**, con un único sistema de diseño y un **modelo de contenido centralizado** que separa la trayectoria real de las demostraciones técnicas.

> **Regla de integridad.** Todo dato profesional procede del CV y la carta de presentación del propietario y vive en `packages/content`. Lo que no está documentado se marca como pendiente (`PENDING_FIELDS`) o como «no documentado»; los laboratorios se presentan explícitamente como demostraciones.

## Mapa del monorepo

| Ruta | Paquete | Responsabilidad | Stack | Puerto dev |
|------|---------|-----------------|-------|-----------|
| `apps/core` | `@portfolio/core` | Experiencia principal, navegación, SEO y orquestación de frames | Next.js 16 (App Router, Cache Components) + Tailwind v4 | 3000 |
| `apps/React` | `@portfolio/react` | Laboratorio *Component Engineering* | React 19 + Vite 8 + Tailwind v4 | 3001 |
| `apps/vue` | `@portfolio/vue` | Laboratorio *Reactive Engineering* | Vue 3.5 + Vite 8 + Tailwind v4 | 3002 |
| `apps/svelte` | `@portfolio/svelte` | Laboratorio *Lightweight Engineering* | Svelte 5 (runes) + Vite 8 + Tailwind v4 | 3003 |
| `apps/Angular` | `@portfolio/angular` | Laboratorio *Enterprise Architecture* | Angular 22 (zoneless, SSR/prerender) + Bootstrap 5.3 | 3004 |
| `packages/contracts` | `@portfolio/contracts` | Protocolo host ↔ frame v2, validación, tema | TypeScript | — |
| `packages/content` | `@portfolio/content` | Modelo de contenido (perfil, experiencia, proyectos, ADRs) | TypeScript | — |
| `packages/design-tokens` | `@portfolio/design-tokens` | Tokens CSS + puentes Tailwind/Bootstrap | CSS | — |
| `e2e` | `@portfolio/e2e` | E2E, accesibilidad (axe) y métricas de carga | playwright-core | — |

En Windows las carpetas `React` y `Angular` usan mayúscula inicial; los nombres de paquete son `@portfolio/react` y `@portfolio/angular`.

## Requisitos

- Node.js 20+ (validado con Node 24) y pnpm 9 (`corepack enable`).
- Google Chrome instalado para `@portfolio/e2e` (usa `playwright-core` con el canal del sistema; `PW_CHANNEL` permite cambiarlo).

## Comandos

```bash
pnpm install
pnpm dev        # las cinco apps en paralelo (Turborepo) → http://localhost:3000
pnpm build      # build de producción de todo el ecosistema
pnpm lint       # ESLint (core, React) · vue-tsc · svelte-check · tsc estricto (Angular, paquetes)
pnpm test       # Vitest: contracts, content, Vue y Angular (unit/contract)
pnpm e2e        # con `pnpm dev` en marcha: integración, overflow, escenarios y axe
pnpm e2e:vitals # contra `next start` del core: LCP, TBT, CLS con CPU 4×
```

Por app: `pnpm --filter @portfolio/<core|react|vue|svelte|angular> dev`.

`pnpm quality` ejecuta las pruebas unitarias y el lint y escribe `docs/testing/quality-report.json`, que el Quality Center del Cockpit publica en el siguiente build.

## Variables de entorno

| Variable | Dónde | Por defecto | Uso |
|----------|-------|-------------|-----|
| `NEXT_PUBLIC_SITE_URL` | core | `http://localhost:3000` | URL canónica, sitemap, Open Graph, JSON-LD |
| `NEXT_PUBLIC_FRAME_URL_REACT` / `_VUE` / `_SVELTE` / `_ANGULAR` | core | `http://localhost:3001…3004` | `src` de cada iframe, origen esperado de sus mensajes y `frame-src` de la CSP |
| `VITE_PORTFOLIO_HOST_ORIGIN` | React, Vue, Svelte | `http://localhost:3000` | Orígenes del host autorizados (uno o varios separados por comas) para mensajes y `frame-ancestors` |
| `PORTFOLIO_HOST_ORIGIN` | Angular | `http://localhost:3000` (`define` de `angular.json`) | Equivalente en Angular; `scripts/build.mjs` lo inyecta como constante de compilación |

No hay secretos: todas las variables son públicas por diseño. Ver [docs/DEPLOY.md](docs/DEPLOY.md).

## Documentación

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — arquitectura objetivo, responsabilidades, navegación, decisiones.
- [docs/CONTRACTS.md](docs/CONTRACTS.md) — protocolo postMessage v2, handshake, validación y ciclo de vida.
- [docs/CONTENT.md](docs/CONTENT.md) — modelo de contenido, niveles de evidencia y campos pendientes.
- [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) — tokens, temas, puentes y convenciones entre frameworks.
- [docs/TESTING.md](docs/TESTING.md) — estrategia de pruebas, resultados y presupuestos de rendimiento.
- [docs/SECURITY.md](docs/SECURITY.md) — CSP, aislamiento de iframes, validación de mensajes, privacidad.
- [docs/DEPLOY.md](docs/DEPLOY.md) — despliegue, entornos y CI/CD.
- [docs/architecture/SYSTEM_OVERVIEW.md](docs/architecture/SYSTEM_OVERVIEW.md) — workspaces, rutas, flujo de preferencias y observabilidad.
- [docs/architecture/LAYOUT_STRATEGIES.md](docs/architecture/LAYOUT_STRATEGIES.md) — las nueve composiciones y cómo conservan el estado.
- [docs/testing/QUALITY_REPORT.md](docs/testing/QUALITY_REPORT.md) — resultados de la última verificación.
- [docs/audit/](docs/audit/) — auditoría inicial y final de esta evolución.
- [docs/decisions/README.md](docs/decisions/README.md) — índice de ADR (fuente: `packages/content/src/adr.ts`, publicados en `/architecture`).
- [AGENTS.md](AGENTS.md) — guía operativa para agentes de código; [CHANGELOG.md](CHANGELOG.md).

## Reglas del repositorio

- Sin MUI. Tailwind y Bootstrap nunca conviven en la misma app; Bootstrap sólo en Angular.
- Los colores, espaciados y movimiento se cambian en `packages/design-tokens/src/tokens.css`, nunca en componentes.
- Ningún dato profesional se escribe en componentes: se añade a `packages/content` con su fuente (`cv`, `carta`, `portfolio`).
