# @portfolio/vue — Reactive Engineering

Laboratorio Vue 3.5 + Vite 8 + Tailwind v4. Puerto dev: **3002**. Embebido en `/lab/vue`; también funciona en standalone.

| Caso | Demuestra |
|------|-----------|
| Formulario por esquema | `useSchemaForm` (visibilidad, errores y payload como `computed`), `SchemaField` con `defineModel`, borrador con `useLocalStorage` (watch + debounce), `TransitionGroup` |
| Componentes asíncronos | `defineAsyncComponent` (carga, timeout), `ErrorBoundary` con `onErrorCaptured` + slot con props, reporte `FRAME_ERROR` |
| Reactividad medida | `ref` profundo vs `shallowRef` + `triggerRef` sobre 20 000 filas, medido en el navegador; caché de `computed` |

Integración con el host: plugin `createHostPlugin()` (`src/host/host.ts`) con `provide/inject`; `watch` de la sección emite `ROUTE`; `app.config.errorHandler` → `FRAME_ERROR`. Sin Pinia (ADR-005).

```bash
pnpm --filter @portfolio/vue dev | build | lint | test
```
