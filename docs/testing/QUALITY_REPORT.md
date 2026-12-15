# Informe de calidad — 2026-12-14

Sólo figura lo que se ejecutó en esta ronda. Datos de máquina: `docs/testing/quality-report.json` (generado por `pnpm quality`, commit base `3363d2b`, Node v24.15.0), publicado en el Quality Center de `/cockpit`.

## Pruebas unitarias, de contrato y lint (`pnpm quality`)

| Comprobación | Resultado |
|--------------|-----------|
| Contratos (`@portfolio/contracts`) | 28/28 |
| Modelo de contenido (`@portfolio/content`) | 21/21 |
| Contraste de las paletas, WCAG AA (`@portfolio/design-tokens`) | 20/20 |
| Angular (vitest) | 108/108 en 15 archivos |
| Vue (vitest) | 5/5 |
| Lint y tipos, los 7 workspaces con tarea de lint | 7/7 |

## Build (`pnpm build`)

7/7 tareas, sin caché. El host prerenderiza como estáticas `/cockpit`, `/design-system`, `/ai-workflow`, `/settings` y `/llms.txt`. Angular: 488,40 kB iniciales (presupuesto 500 kB). React: 257,64 kB (81,82 kB gzip).

## Pruebas en navegador (Chrome, ecosistema en `pnpm dev`)

| Suite | Resultado |
|-------|-----------|
| Integración, 4 frames (handshake, bus, altura, NAVIGATE→ROUTE, hash, tema y paleta, deep link, overflow 320/375/768, consola) | Todo OK tras corregir el desbordamiento de Angular (estaba en 205–623 px) |
| Barrido de overflow del host, 17 rutas × 8 anchos (320–1920 px) | OK tras corregir un tooltip que desbordaba 25 px en `/` a 320 px |
| Escenarios Vue y Svelte | OK tras corregir la etiqueta errónea de la prueba de Svelte |
| Smoke del Cockpit (script ad hoc, no versionado) | Los 4 frames conectados (handshake 0,5–1,1 s y RTT 1,4–3 ms, en modo dev); los mensajes inválidos se rechazan en ambas direcciones con su motivo; Theme Sync coincide en los 9 valores × 4 frames; 0 errores de consola |
| axe (WCAG 2.0/2.1/2.2 A y AA) | **Incompleta.** La primera pasada encontró 6 tipos de violación, todos corregidos (ver FINAL_AUDIT). La pasada de verificación llegó a 16 auditorías (paleta ivory, modo claro), las 16 con 0 violaciones. Después el sistema se quedó sin memoria y se detuvieron los servidores de desarrollo y la auditoría |

## No ejecutado en esta ronda

- axe completo (8 paletas × 2 modos o, como mínimo, `PALETTES=ivory,forest,eclipse`) después de las correcciones.
- `pnpm e2e:vitals` (rendimiento con CPU 4×).
- Revisión con lector de pantalla.

Para completar: `pnpm dev`, y en otra terminal `PALETTES=ivory,forest,eclipse pnpm --filter @portfolio/e2e a11y` y `pnpm e2e`.
