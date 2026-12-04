# @portfolio/svelte — Lightweight Engineering

Laboratorio Svelte 5 (runes) + Vite 8 + Tailwind v4. Puerto dev: **3003**. Embebido en `/lab/svelte`; también funciona en standalone.

| Caso | Demuestra |
|------|-----------|
| Lista virtualizada | 10 000 filas con ~16 nodos en el DOM: `$state.raw`, `$derived` para la ventana visible, `$effect` + `ResizeObserver` con limpieza |
| Transiciones con propósito | `animate:flip`, `fly`/`fade`, duraciones anuladas con `prefersReducedMotion`; puntuación derivada, nunca almacenada |
| Carga diferida y errores | `{#await import()}` + `<svelte:boundary>` (dentro de `{:then}`) con snippet `failed` y reporte `FRAME_ERROR` |

Integración con el host: clase `HostState` con campos `$state` y `createContext` (`src/lib/host.svelte.ts`). Sin stores: las runes cubren el estado compartido.

```bash
pnpm --filter @portfolio/svelte dev | build | lint
```
