# Visión del sistema

Complementa [docs/ARCHITECTURE.md](../ARCHITECTURE.md) con las piezas añadidas en esta entrega. Para el protocolo, ver [docs/CONTRACTS.md](../CONTRACTS.md).

## Workspaces

| Workspace | Carpeta | Responsabilidad | Depende de |
|-----------|---------|-----------------|------------|
| @portfolio/core | `apps/core` | Host Next.js 16: perfil, proyectos, ingeniería, Cockpit, Design System, configuración, SEO | contracts, content, design-tokens |
| @portfolio/react | `apps/React` | React Engineering Lab (7 secciones) | contracts, design-tokens |
| @portfolio/angular | `apps/Angular` | Angular Enterprise Lab (10 secciones, Bootstrap 5.3) | contracts, design-tokens |
| @portfolio/vue | `apps/vue` | Reactive Engineering (Vue 3) | contracts, design-tokens |
| @portfolio/svelte | `apps/svelte` | Lightweight Engineering (Svelte 5) | contracts, design-tokens |
| @portfolio/contracts | `packages/contracts` | Protocolo postMessage, cliente del frame, paletas, esquema de preferencias | — |
| @portfolio/content | `packages/content` | Modelo de contenido profesional y ADR | — |
| @portfolio/design-tokens | `packages/design-tokens` | tokens.css + puentes Tailwind y Bootstrap | — |

Las aplicaciones nunca dependen entre sí; el Cockpit lo muestra a partir de los `package.json` reales (Architecture Explorer).

## Rutas del host

| Ruta | Contenido | Datos |
|------|-----------|-------|
| `/` | Portada según la composición elegida | content |
| `/projects`, `/projects/[id]` | Fichas de proyecto | content |
| `/engineering`, `/engineering/*`, `/architecture` | Dominios, diagramas, ADR | content |
| `/lab`, `/lab/[framework]` | Microfrontend incrustado con bus de mensajes | iframe + protocolo |
| `/cockpit` | Caso real documentado: consola, BFF, microservicio, Oracle, MongoDB e IA | `packages/content/src/cockpit-case.ts` |
| `/lab/integration` | Angular ↔ React editan el mismo registro a través del host (ADR-010) | iframes + RECORD_PUSH / RECORD_STATE + sessionStorage |
| `/engineering/oracle`, `/engineering/mongodb` | Guías por motor; `/engineering/data` queda como índice | content |
| `/lab/monitor` | 11 módulos de observabilidad del ecosistema | navegador (en vivo) + build (package.json, informe de calidad) |
| `/design-system` | Tokens con valor calculado y su proyección a Tailwind/Bootstrap; galería de componentes | tokens.css + puentes, leídos en build |
| `/ai-workflow` | Reglas de uso de IA y un caso documentado | estático |
| `/settings` | Centro de Configuración con vista previa clara/oscura simultánea (iframes con `?preview-theme=`) | localStorage |
| `/responsive` | Vista multi-viewport | iframes del propio sitio |
| `/cv` | CV web y PDF | content |
| `/llms.txt`, `/sitemap.xml`, `/robots.txt` | Índices para agentes y buscadores | content |

## Flujo de preferencias

```
SETTINGS_SCHEMA (contracts)
  ├─ settingsInitSnippet() ─▶ <head> script ─▶ html[data-*] antes del pintado
  ├─ SettingsProvider (useSyncExternalStore sobre localStorage, sincronía entre pestañas)
  │     └─ ConfigurationCenter: elegir, exportar, importar (validateSettings), compartir (?cfg=)
  └─ pickFrameAppearance() ─▶ HOST_READY/THEME.appearance ─▶ frame: applySettingsToElement()
tokens.css reacciona a html[data-density|radius|shadow|motion|contrast|text-scale|focus|font]
```

## Observabilidad (Cockpit)

- `EcosystemProvider` monta los cuatro frames bajo demanda; cada `FrameSlot` usa el mismo `useFrameBridge` que `/lab/[framework]`.
- `useFrameBridge` expone métricas medidas: tiempo de handshake, RTT de FRAME_PING/PONG, mensajes enviados, recibidos, rechazados por el host, rechazados por el frame (FRAME_REJECTED) y descartados por la partición simulada.
- Las acciones simuladas (partición, timeout forzado) se registran con estado `simulated` y se rotulan en la interfaz.
- Quality Center lee `docs/testing/quality-report.json`, generado por `pnpm quality`; si no existe, lo dice.
