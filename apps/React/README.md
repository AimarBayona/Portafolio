# @portfolio/react — Component Engineering

Laboratorio React 19 + Vite 8 + Tailwind v4. Puerto dev: **3001**. Embebido en `/lab/react`; también funciona en standalone.

| Caso | Demuestra |
|------|-----------|
| Compound components | `Tabs` genérico y accesible con Context privado y `useControllableState` (controlado / no controlado) |
| Render diferido | `useDeferredValue` + `memo` + `useMemo` sobre 3 000 filas sintéticas |
| Suspense y errores | `React.lazy` + `use(promise)` + Error Boundary con reporte `FRAME_ERROR` |

Integración con el host: `src/host/HostProvider.tsx` (Context; conexión en `ref`, `disconnect` en la limpieza del efecto).
Calidad: TS `strict` + `noUncheckedIndexedAccess`, reglas del React Compiler en ESLint.

```bash
pnpm --filter @portfolio/react dev | build | lint
```
