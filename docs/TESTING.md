# Estrategia de pruebas

Pirámide pragmática: la lógica sin UI se prueba en unidad; la integración entre runtimes (el verdadero riesgo de esta arquitectura) se prueba de extremo a extremo con navegador real.

| Nivel | Qué | Dónde | Comando |
|-------|-----|-------|---------|
| Contrato | Esquemas de mensajes (incl. `palette`), origin/source, reintentos del handshake, sin rutas duplicadas, `disconnect`, standalone, aplicación de paleta en el frame | `packages/contracts/src/contracts.test.ts` (34; incluye PROBE/FRAME_REJECTED/appearance, RECORD_PUSH/RECORD_STATE con reglas, conflictos y preset por defecto y el esquema de preferencias: validación, importación, enlace compartido, script inicial) | `pnpm test` |
| Integridad de contenido | Fuentes, evidencia, pendientes, sin métricas inventadas, ADR referenciados existentes, fragmentos `portfolio` presentes literalmente en su archivo, proyectos profesionales sin código, prácticas y recorridos coherentes con la evidencia | `packages/content/src/content.test.ts` (21) | `pnpm test` |
| Contraste de tokens | WCAG AA de cada par texto/fondo en 3 paletas × 2 modos, paridad claro/oscuro, canales `-rgb`, muestras de `PALETTE_META` | `packages/design-tokens/test/contrast.test.mjs` (20) | `pnpm test` |
| Unidad | Composables Vue (`useSchemaForm`, `useLocalStorage`) | `apps/vue/src/composables/composables.test.ts` (5) | `pnpm test` |
| Unidad / componente | App, rutas de cada sección, validadores, stores con signals, flujo RxJS con tiempo virtual, guards y resolvers, ámbitos de DI, extractos de código presentes literalmente en su archivo, render de cada página | `apps/Angular/src/**/*.spec.ts` (108 en 15 archivos) | `pnpm test` |
| Tipos | TS estricto (`strict`, `noUncheckedIndexedAccess`, `strictTemplates`) | todas las apps | `pnpm lint` |
| Integración E2E | Handshake, bus, altura, NAVIGATE→ROUTE, hash, THEME claro/oscuro desde el selector, paleta propagada (`data-palette`) y restaurada, deep link, overflow 320/375/768 (host y frame), consola limpia — por frame | `e2e/src/integration.mjs` (17 × 4) | `pnpm e2e` |
| Responsive | Sin desbordamiento horizontal en 17 rutas (las 13 anteriores más `/cockpit`, `/design-system`, `/ai-workflow`, `/settings`) a 320–1920 px (8 anchos) | `e2e/src/integration.mjs --home` | `pnpm e2e` |
| Escenarios | Formulario por esquema, borrador persistido, componentes asíncronos, ErrorBoundary→FRAME_ERROR, reactividad medida (Vue) · virtualización 10 000 filas, filtros, FLIP, `svelte:boundary`, reduced motion (Svelte) | `e2e/src/scenarios-*.mjs` (16 + 18) | `pnpm e2e` |
| Accesibilidad | axe-core, reglas WCAG 2.0/2.1/2.2 A y AA, 8 paletas × 2 modos (`PALETTES=` para acotar), 17 rutas del host + todas las secciones que declara cada frame (React 7, Angular 10, Vue 3, Svelte 3) | `e2e/src/a11y.mjs` (150 auditorías) | `pnpm e2e` |
| Rendimiento | FCP, LCP, TBT, CLS, JS transferido con CPU 4× y red lenta | `e2e/src/vitals.mjs` | `pnpm e2e:vitals` |
| Informe | Ejecuta pruebas unitarias + lint y escribe `docs/testing/quality-report.json` (Quality Center del Cockpit) | `scripts/quality-report.mjs` | `pnpm quality` |

`pnpm e2e` requiere el ecosistema en marcha (`pnpm dev`). Para otros puertos: `HOST_URL` y `NEXT_PUBLIC_FRAME_URL_*`.

## Resultados de la última ejecución

Ver [docs/testing/QUALITY_REPORT.md](testing/QUALITY_REPORT.md) (2026-12-14). Lo que sigue es la ronda anterior, conservada como histórico.

## Ronda anterior

- `pnpm lint`: 7/7 tareas. `pnpm test`: 7/7 tareas (52 tests: contenido 11 · contratos 17 · tokens 9 · Vue 5 · Angular 10). `pnpm build`: 7/7 tareas.
- E2E integración: 4 frames × handshake, bus, altura, NAVIGATE→ROUTE, tema y paleta, overflow — todas OK. Overflow del host: 13 rutas × 8 anchos sin desbordamiento. Escenarios Vue y Svelte: OK.
- axe: 0 violaciones en 150 auditorías (3 paletas × 2 modos × 25 vistas).
- Defectos encontrados por esta ronda y corregidos:
  - `/responsive` desbordaba ~1 300 px por debajo de 1280 px: los `<input class="sr-only">` (absolutos) escapaban del recorte de la fila desplazable de dispositivos → etiquetas `relative` y pistas `minmax(0,1fr)`.
  - `<code>` de Bootstrap (#d63384) a 3,5–3,96:1 sobre las superficies cálidas de las paletas claras → `--bs-code-color` mapeado a `--color-primary-ink` en el puente.
  - Falso positivo intermitente de contraste al medir durante `transition-colors` → la auditoría espera a que terminen las transiciones CSS.
  - LCP de la portada 3,1 s: el enunciado del hero partía de opacidad 0 y su acento serif llegaba el último → entrada desde 0,4 y sólo la cursiva de Instrument Serif, precargada.
  - CLS 0,2 en `/responsive` por el alto del escenario calculado en cliente → alto fijo en CSS.

axe detecta una parte de los criterios WCAG; el teclado (pestañas con flechas/Home/End, menú móvil con Escape y retorno de foco, región desplazable enfocable, redimensionador con flechas) se verificó en el diseño de los componentes y con los escenarios E2E, y queda pendiente una revisión con lector de pantalla.

## Rendimiento (laboratorio, móvil emulado: CPU 4×, 150 ms, ~1,6 Mbps)

Build de producción (`next start`), máquina sin otros servidores activos; mediana aproximada de dos ejecuciones.

| Ruta | LCP | TBT | CLS | JS transferido |
|------|-----|-----|-----|----------------|
| `/` | 1,72 s | 0,33 s | 0 | 144 kB |
| `/projects` | 1,30 s | 0,29 s | 0 | 147 kB |
| `/projects/portfolio-ecosystem` | 1,53 s | 0,26 s | 0 | 147 kB |
| `/engineering/backend` | 1,56 s | 0,29 s | 0 | 147 kB |
| `/engineering/data` | 1,61 s | 0,26 s | 0 | 146 kB |
| `/architecture` | 1,58 s | 0,31 s | 0 | 143 kB |
| `/responsive` | 1,77 s | 0,48–0,85 s | 0 | 145 kB |
| `/cv` | 1,35 s | 0,27 s | 0 | 144 kB |
| `/lab/react` | 1,38 s | 0,31 s | 0 | 150 kB |

Presupuesto: **LCP ≤ 2,5 s · CLS ≤ 0,1 · TBT ≤ 600 ms**. Se cumple en todas las rutas salvo el TBT de `/responsive`, que oscila alrededor del límite.

- La portada pasó de 1,46 s a ~0,33 s de TBT al llevar el detalle de proyectos y la arquitectura a rutas propias y dejar resúmenes en el inicio.
- `/responsive` incrusta por diseño una segunda instancia completa del sitio (mismo origen, mismo hilo principal); su hidratación cuenta en el TBT de la página. Es el coste de mostrar el sitio real en lugar de capturas.
- INP requiere interacciones reales: se medirá con RUM (`web-vitals` → endpoint de analítica) una vez desplegado.
- Las mediciones con los servidores de desarrollo recompilando en paralelo triplican el TBT: medir siempre con la máquina en reposo.

Bundles de los microfrontends (gzip, inicial): React ≈ 78 kB · Vue ≈ 35 kB · Svelte ≈ 25 kB · Angular ≈ 106 kB (presupuesto Angular 500 kB raw / actual 475 kB). Las demos secundarias se cargan en chunks propios.
