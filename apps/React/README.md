# @portfolio/react — React Engineering Lab

Laboratorio React 19 + Vite 8 + Tailwind v4. Puerto dev: **3001**. Embebido en `/lab/react`; también funciona en standalone.
Cada demo tiene Preview, Inspector e Implementación (código real importado con `?raw`). Sin dependencias de UI, estado, formularios ni virtualización.

| Sección (`SECTIONS`) | Demuestra |
|------|-----------|
| `overview` | Índice de laboratorios |
| `components` | Playgrounds de `Tabs` y `Popover` (compound components, controlado/no controlado, `createPortal`, ref como prop, genéricos) y casos límite |
| `state` | Context + `useReducer` frente a store externo (`useSyncExternalStore`, selectores, sessionStorage, BroadcastChannel) con contadores de render |
| `performance` | Banco de pruebas medido con `<Profiler>` y `performance.now()`: memo/useMemo/useCallback/useDeferredValue, virtualización propia, `React.lazy` |
| `resilience` | Error Boundaries por widget, reintentos con backoff (servicio simulado), `reportError` al host |
| `forms` | Esquema tipado propio, campos dependientes, validación asíncrona simulada, accesibilidad de errores |
| `architecture` | Árbol de `src/` generado con `import.meta.glob`, responsabilidades y plan de pruebas |

Estructura: `src/host` (adaptador del host), `src/shared` (UI, hooks, utilidades), `src/features/<sección>` (un chunk lazy por sección).
El build resuelve `react-dom/client` → `react-dom/profiling` (vite.config.ts) para que `<Profiler>` mida también en producción.
Calidad: TS `strict` + `noUncheckedIndexedAccess`, reglas del React Compiler en ESLint.

```bash
pnpm --filter @portfolio/react dev | build | lint
```
