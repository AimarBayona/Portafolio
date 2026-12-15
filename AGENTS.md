# AGENTS.md

Guía para agentes de código (y personas) que trabajen en este monorepo. Las reglas completas del proyecto están en `CLAUDE.md`; aquí está lo operativo.

## Qué es

Portafolio profesional construido como ecosistema: un host Next.js 16 (`apps/core`) que orquesta cuatro microfrontends independientes (React 19, Angular 22, Vue 3, Svelte 5) incrustados en iframes y comunicados por un protocolo postMessage tipado (`packages/contracts`).

## Mapa

| Carpeta | Paquete | Notas |
|---------|---------|-------|
| `apps/core` | @portfolio/core | Next.js App Router con Cache Components; Tailwind v4 |
| `apps/React` | @portfolio/react | **R mayúscula** (Windows distingue en git) |
| `apps/Angular` | @portfolio/angular | **A mayúscula**; Bootstrap 5.3, el único con Bootstrap |
| `apps/vue`, `apps/svelte` | @portfolio/vue, @portfolio/svelte | Tailwind v4 |
| `packages/contracts` | Protocolo, cliente del frame, paletas, esquema de preferencias | Sin dependencias de framework |
| `packages/content` | Contenido profesional, ADR | Fuente única de datos profesionales |
| `packages/design-tokens` | tokens.css + puentes | Fuente única del sistema visual |
| `e2e` | Pruebas de navegador con playwright-core | Necesitan `pnpm dev` y Chrome |

## Comandos

```bash
pnpm install
pnpm dev        # host :3000, React :3001, Vue :3002, Svelte :3003, Angular :3004
pnpm lint       # tipos + eslint en todos los workspaces
pnpm test       # vitest y node:test
pnpm build
pnpm quality    # ejecuta pruebas + lint y escribe docs/testing/quality-report.json (lo publica el Cockpit)
pnpm e2e        # con el ecosistema en marcha
```

## Reglas que no se negocian

1. **Integridad del contenido.** Ningún dato profesional (empresas, cargos, fechas, métricas, tecnologías usadas en un empleo) se escribe en componentes ni se inventa. Se añade a `packages/content` con su fuente (`cv`, `carta`, `portfolio`) y su nivel de evidencia (`professional`, `complementary`, `skill`, `demo`). Si un dato no consta, se deja `null` y se documenta como pendiente.
2. **Demostración ≠ experiencia.** Lo construido en este repositorio es `demo`. Las simulaciones se rotulan en la interfaz.
3. **Stack.** Sin MUI. Tailwind y Bootstrap nunca en la misma app. No se añaden dependencias sin justificar la necesidad.
4. **Estilos.** Colores, espacios, radios y movimiento salen de `tokens.css`; los componentes usan tokens, no valores sueltos.
5. **Contratos.** Un cambio de protocolo es aditivo (campo opcional o mensaje nuevo con validador) o sube `PORTFOLIO_MESSAGE_VERSION`. Se acompaña de pruebas en `packages/contracts/src/contracts.test.ts` y de una entrada en `docs/CONTRACTS.md`.
6. **Decisiones.** Una decisión de arquitectura nueva es un ADR en `packages/content/src/adr.ts` y una fila en `docs/decisions/README.md`.
7. **Verificación.** Nada se da por terminado sin `pnpm lint`, `pnpm test` y `pnpm build` en verde; los cambios visuales, además, con `pnpm e2e` (overflow 320–1920 px, axe).

## Dónde mirar

- Arquitectura: `docs/ARCHITECTURE.md`, `docs/architecture/SYSTEM_OVERVIEW.md`, `docs/architecture/LAYOUT_STRATEGIES.md`
- Protocolo: `docs/CONTRACTS.md`
- Contenido: `docs/CONTENT.md`
- Pruebas: `docs/TESTING.md`, `docs/testing/QUALITY_REPORT.md`
- Seguridad: `docs/SECURITY.md`
