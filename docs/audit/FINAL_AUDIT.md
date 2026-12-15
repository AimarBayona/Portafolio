# Auditoría final

Estado tras esta evolución (2026-12-14), frente a los hallazgos de [INITIAL_AUDIT.md](INITIAL_AUDIT.md). Resultados de pruebas en [QUALITY_REPORT.md](../testing/QUALITY_REPORT.md).

## Hallazgos resueltos

| Hallazgo inicial | Estado | Dónde |
|------------------|--------|-------|
| Textos genéricos en la portada | Sustituidos por enunciados concretos; el enfoque de trabajo enlaza a evidencia | `components/home/*`, `app/projects/page.tsx`, `app/lab/page.tsx` |
| Un único layout | Seis composiciones sobre el contrato `LayoutStrategy`, sin perder el estado de un laboratorio | ADR-007, `docs/architecture/LAYOUT_STRATEGIES.md` |
| Configuración limitada | Centro de Configuración con apariencia, composición, accesibilidad, experiencia y persistencia (exportar, importar validado, compartir, restablecer) | ADR-008, `/settings` |
| Jerarquía React/Angular | Accesos propios en la navegación primaria; laboratorios ampliados (7 y 10 secciones) | `config/site.ts`, `apps/React`, `apps/Angular` |
| Integración no observable | Cockpit con 11 módulos; métricas medidas; rechazos visibles en ambas direcciones | ADR-009, `/cockpit` |
| Design System sin explorador | Tokens con valor calculado y correspondencia Tailwind/Bootstrap leída de los puentes; galería de componentes | `/design-system` |
| Sin sección de IA | Reglas de uso y caso documentado; sin afirmar uso profesional previo | `/ai-workflow` |
| Repositorio poco legible para agentes | AGENTS.md, `/llms.txt`, índice de ADR, docs de arquitectura | raíz y `docs/` |
| SEO | Nodo `WebSite`, rutas nuevas en el sitemap, metadata y canonical por ruta | `lib/structured-data.ts`, `app/sitemap.ts` |
| Resultados de pruebas manuales | `pnpm quality` genera un informe que el Cockpit publica | `scripts/quality-report.mjs` |

## Defectos encontrados durante la verificación (y corregidos)

1. Angular: los hijos de `.d-grid` tomaban el ancho de un `<pre>` (desbordamiento de 205–623 px entre 320 y 768 px) — lo detectó la prueba E2E de integración.
2. Portada a 320 px: un tooltip centrado ensanchaba el documento 25 px — barrido de overflow.
3. axe: nombre accesible distinto del texto visible en los nodos del mapa Full Stack (defecto anterior a esta entrega); `<dd>` fuera de grupo en el Contract Inspector; regiones desplazables sin acceso por teclado en Design System, Configuración y el laboratorio React.
4. Lint: `setState` síncrono dentro de un efecto en el Performance Monitor.
5. Build: lectura de disco no cacheada que impedía prerenderizar `/cockpit` (Cache Components) → `"use cache"`.
6. E2E Svelte: la prueba buscaba una etiqueta inexistente (defecto anterior).

## Pendiente (no se marca como hecho)

- **axe completo tras las correcciones**: la pasada de verificación se detuvo a las 16 auditorías (todas sin violaciones) porque el sistema se quedó sin memoria. Falta repetirla con al menos las 3 paletas de autor en ambos modos.

- **Rendimiento de laboratorio** (`pnpm e2e:vitals`, CPU 4×): no se ejecutó en esta ronda; requiere `next start` en el puerto 3000 sin el entorno de desarrollo. Las cifras de docs/TESTING.md son de la ronda anterior. El tamaño inicial del laboratorio React pasó de 253 kB a 258 kB por usar el build de perfilado de react-dom.
- **Lector de pantalla**: sin revisión manual con NVDA/VoiceOver.
- **Composiciones alternativas**: revisadas con el barrido de overflow sólo en la composición por defecto; bento, minimal, corporativa e inmersiva no tienen todavía prueba E2E propia.
- **Laboratorio React**: sin test runner propio (la sección de arquitectura lo indica); si el chunk de una sección falla al descargarse, React.lazy cachea el fallo y hay que recargar.
- **Angular**: `/routing/*` se renderiza en cliente; las utilidades responsive de Bootstrap se generan sólo para display, margin-top y padding (presupuesto de 500 kB).
- **Quality Center**: refleja el último `pnpm quality` publicado en un build, no el estado en tiempo real. (El hash de Turborepo del build del host incluye el informe y los `package.json` que lee, así que un informe nuevo invalida la caché.)
- **Portadas alternativas**: se renderizan en cliente; los buscadores indexan la editorial.
