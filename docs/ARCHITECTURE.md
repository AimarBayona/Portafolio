# Arquitectura

## Visión

Cinco aplicaciones, una experiencia. El **core** (Next.js) es dueño de la identidad, la navegación global, el SEO y la orquestación; cada **microfrontend** es dueño de su dominio técnico y se ejecuta aislado en un iframe. Nada se comparte en tiempo de ejecución salvo mensajes validados; en tiempo de build se comparten tres paquetes.

```
                       ┌──────────────────────────── packages ────────────────────────────┐
                       │  @portfolio/contracts   @portfolio/content   @portfolio/design-tokens │
                       └──────────┬──────────────────────┬──────────────────────┬──────────┘
                                  │ (build)              │ (build, sólo core)    │ (build, CSS)
┌─────────────────────────────────▼──────────────────────▼──────────────────────▼─────────┐
│ core · Next.js 16 (host)                                                                 │
│  /  /projects[/id]  /engineering[/frontend|backend|data]  /architecture                  │
│  /lab[/framework]  /responsive  /cv                                                      │
│  FrameHost ── iframe (sandbox) ──► react | angular | vue | svelte                         │
│      ▲  useFrameBridge: handshake · altura · ruta · tema · errores · bus de eventos       │
└──────┼───────────────────────────────────────────────────────────────────────────────────┘
       │ postMessage v2 (origin + source + esquema validados en ambos extremos)
┌──────┴─────────┐ ┌────────────────┐ ┌────────────────┐ ┌────────────────────────────┐
│ React 19       │ │ Vue 3          │ │ Svelte 5       │ │ Angular 22 + Bootstrap 5.3 │
│ HostProvider   │ │ createHostPlugin│ │ HostState      │ │ HostBridge (DI)            │
└────────────────┘ └────────────────┘ └────────────────┘ └────────────────────────────┘
```

## Responsabilidades

| Pieza | Es dueña de | No hace |
|-------|-------------|---------|
| core | Rutas públicas, navegación global, tema (modo × paleta, preferencia + sistema), SEO, CSP, estados de carga/error de frames, URL (`/lab/<id>#<sección>`) | Lógica de las demos |
| microfrontend | Sus secciones (`overview`, `cases`, `architecture`), sus demos, su navegación interna en modo standalone | Navegar el host, leer su DOM, decidir el tema |
| contracts | Forma y validación de mensajes, handshake, ResizeObserver, captura de errores | Conocer frameworks |
| content | Datos profesionales con fuente y nivel de evidencia | Presentación |
| design-tokens | Valores visuales y su mapeo a Tailwind/Bootstrap | Componentes |

## Navegación

- **Global:** cabecera del core (Inicio, Arquitectura, Laboratorio, CV) con menú móvil accesible.
- **Laboratorio:** `/lab/<framework>` (rutas estáticas generadas). El selector de secciones vive en el host; al pulsar envía `NAVIGATE` y el frame responde con `ROUTE`. El host refleja la sección en el hash (`history.replaceState`), por lo que `/lab/vue#cases` es un enlace profundo estable.
- **Standalone:** si un microfrontend no está dentro de un iframe, muestra su propia navegación y no intenta conectarse.

## Decisiones (ADR)

| ADR | Decisión | Motivo principal |
|-----|----------|------------------|
| 001 | Iframes + postMessage, no Module Federation | Aislamiento real de CSS/JS entre cuatro runtimes y versiones independientes |
| 002 | Un frame por ruta, cargado bajo demanda | El coste de cuatro runtimes sólo se paga al visitar su laboratorio |
| 003 | Modelo de contenido centralizado con evidencia | Integridad: lo no documentado no se puede presentar como experiencia |
| 004 | Tokens CSS como fuente única + puentes | Un cambio de tema en un sitio, sin tocar las apps |
| 005 | Sin Pinia en Vue | No hay estado compartido entre vistas que lo justifique |
| 006 | Tema en dos ejes: modo × paleta, con contraste verificado | Ocho paletas y una personalizada sin multiplicar componentes; las generadas y la personalizada salen de `derivePalette`, que garantiza AA por construcción; el contraste se comprueba en CI desde tokens.css |

El texto completo (contexto, alternativas, consecuencias) está en `packages/content/src/adr.ts` y se publica en `/architecture`.

Decisiones adicionales tomadas durante la implementación:

- **Svelte sin stores:** las runes en `.svelte.ts` cubren el estado compartido; un store sólo se justificaría para interoperar con APIs de suscripción.
- **Angular con Bootstrap modular:** se importan sólo los módulos SCSS usados (presupuesto inicial 500 kB; actual ≈ 475 kB). El puente de tokens se importa **sin extensión** para que Sass lo inline después de Bootstrap (con `.css` el bundler lo elevaba por encima y Bootstrap ganaba la cascada).
- **`<svelte:boundary>` dentro de `{:then}`:** un boundary que envuelve el `{#await}` no captura el render posterior a la resolución (verificado con E2E).

## Estrategia responsive

Mobile-first con breakpoints de tokens. Regla base `grid-template-columns: minmax(0, 1fr)` en `.grid` (core y `frame-base.css`) para que el contenido largo no desborde. Los iframes ocupan el 100 % del ancho y su alto lo dicta el frame (`RESIZE`, mínimo 480 px). Validado sin desbordamiento horizontal a 320, 375, 390, 430, 768, 1024, 1440 y 1920 px.
