# Estrategia de pruebas

Pirámide pragmática: la lógica sin UI se prueba en unidad; la integración entre runtimes (el verdadero riesgo de esta arquitectura) se prueba de extremo a extremo con navegador real.

| Nivel | Qué | Dónde | Comando |
|-------|-----|-------|---------|
| Contrato | Esquemas de mensajes (incl. `palette`), origin/source, reintentos del handshake, sin rutas duplicadas, `disconnect`, standalone, aplicación de paleta en el frame | `packages/contracts/src/contracts.test.ts` (17) | `pnpm test` |
| Integridad de contenido | Fuentes, evidencia, pendientes, sin métricas inventadas, ADR referenciados existentes, fragmentos `portfolio` presentes literalmente en su archivo, proyectos profesionales sin código, prácticas y recorridos coherentes con la evidencia | `packages/content/src/content.test.ts` (11) | `pnpm test` |
| Contraste de tokens | WCAG AA de cada par texto/fondo en 3 paletas × 2 modos, paridad claro/oscuro, canales `-rgb`, muestras de `PALETTE_META` | `packages/design-tokens/test/contrast.test.mjs` (9) | `pnpm test` |
| Unidad | Composables Vue (`useSchemaForm`, `useLocalStorage`) | `apps/vue/src/composables/composables.test.ts` (5) | `pnpm test` |
| Unidad / componente | App, validadores, store de releases, guard `canMatch` | `apps/Angular/src/**/*.spec.ts` (10) | `pnpm test` |
| Tipos | TS estricto (`strict`, `noUncheckedIndexedAccess`, `strictTemplates`) | todas las apps | `pnpm lint` |
| Integración E2E | Handshake, bus, altura, NAVIGATE→ROUTE, hash, THEME claro/oscuro desde el selector, paleta propagada (`data-palette`) y restaurada, deep link, overflow 320/375/768 (host y frame), consola limpia — por frame | `e2e/src/integration.mjs` (17 × 4) | `pnpm e2e` |
| Responsive | Sin desbordamiento horizontal en 13 rutas (`/`, `/projects`, 3 historias, `/engineering` y sus 3 dominios, `/architecture`, `/lab`, `/responsive`, `/cv`) a 320–1920 px (8 anchos) | `e2e/src/integration.mjs --home` | `pnpm e2e` |
| Escenarios | Formulario por esquema, borrador persistido, componentes asíncronos, ErrorBoundary→FRAME_ERROR, reactividad medida (Vue) · virtualización 10 000 filas, filtros, FLIP, `svelte:boundary`, reduced motion (Svelte) | `e2e/src/scenarios-*.mjs` (16 + 18) | `pnpm e2e` |
| Accesibilidad | axe-core, reglas WCAG 2.0/2.1/2.2 A y AA, 3 paletas × 2 modos (`PALETTES=` para acotar), 13 rutas del host + 3 secciones de cada frame | `e2e/src/a11y.mjs` (150 auditorías) | `pnpm e2e` |
| Rendimiento | FCP, LCP, TBT, CLS, JS transferido con CPU 4× y red lenta | `e2e/src/vitals.mjs` | `pnpm e2e:vitals` |

`pnpm e2e` requiere el ecosistema en marcha (`pnpm dev`). Para otros puertos: `HOST_URL` y `NEXT_PUBLIC_FRAME_URL_*`.

## Resultados de la última ejecución

- `pnpm lint`: 7/7 tareas. `pnpm test`: 6/6 tareas (29 tests). `pnpm build`: 7/7 tareas.
- E2E integración: 68/68. Overflow: 32 combinaciones sin desbordamiento. Escenarios: 34/34.
- axe: 0 violaciones en 34 auditorías. Hallazgos corregidos en el proceso: nombre accesible del logotipo (WCAG 2.5.3), contraste de `text-subtle` (4,47 → 5,01:1), contraste de botones Bootstrap en oscuro (puente no aplicado).
- Defectos reales encontrados por E2E y corregidos: overflow a 320 px por columnas `auto` en grids; hash sin `hashchange`; regex del formulario Vue sin flag `u` (rechazaba tildes); `svelte:boundary` exterior no capturaba el render tras `{#await}`.

axe detecta una parte de los criterios WCAG; el teclado (pestañas con flechas/Home/End, menú móvil con Escape y retorno de foco, región desplazable enfocable) se verificó manualmente en el diseño de los componentes y con los escenarios E2E, y queda pendiente una revisión con lector de pantalla.

## Rendimiento (laboratorio, móvil emulado: CPU 4×, 150 ms, ~1,6 Mbps)

| Ruta | LCP | TBT | CLS | JS transferido |
|------|-----|-----|-----|----------------|
| `/` | 2,16 s | 1,46 s | 0 | 145 kB |
| `/architecture` | 1,45 s | 0,64 s | 0 | 140 kB |
| `/lab` | 1,20 s | 0,49 s | 0 | 144 kB |
| `/cv` | 1,28 s | 0,51 s | 0 | 141 kB |
| `/lab/react` | 1,32 s | 0,53 s | 0 | 144 kB |

Presupuesto: **LCP ≤ 2,5 s · CLS ≤ 0,1 · TBT ≤ 600 ms**. LCP y CLS se cumplen en todas las rutas. **TBT no se cumple en `/` y está en el límite en `/architecture`.**

Diagnóstico: en `/cv` (285 nodos) el bloqueo es una única tarea de ~520 ms: el arranque del runtime de React 19 + Next (~117 kB gzip, ~390 kB descomprimidos), es decir, el coste base del framework. En `/` se suma la hidratación de un documento grande (1 829 nodos, 221 kB de payload RSC). Sin limitación de CPU el TBT es 0 en todas las rutas.

Siguientes pasos, por impacto: (1) reducir el payload RSC del inicio moviendo el detalle de proyectos/experiencia a rutas propias y dejando resúmenes en la portada; (2) diagramas SVG estáticos como assets en lugar de JSX; (3) medir INP con RUM (`web-vitals` → endpoint de analítica) una vez desplegado, porque INP requiere interacciones reales.

Bundles de los microfrontends (gzip, inicial): React ≈ 78 kB · Vue ≈ 35 kB · Svelte ≈ 25 kB · Angular ≈ 106 kB (presupuesto Angular 500 kB raw / actual 475 kB). Las demos secundarias se cargan en chunks propios.
