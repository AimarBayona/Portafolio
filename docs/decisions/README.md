# Decisiones de arquitectura (ADR)

Fuente única: `packages/content/src/adr.ts` (tipada; se publica en `/architecture` con contexto, restricciones, decisión, implementación, ventajas, limitaciones y alternativas). Este índice evita duplicar el texto en Markdown.

| ADR | Título | Estado |
|-----|--------|--------|
| ADR-001 | Integración de microfrontends mediante iframes y postMessage | Aceptada |
| ADR-002 | Carga de microfrontends bajo demanda por ruta | Aceptada |
| ADR-003 | Modelo de contenido centralizado con niveles de evidencia | Aceptada |
| ADR-004 | Tokens CSS como única fuente del sistema visual | Aceptada |
| ADR-005 | Sin Pinia en el microfrontend Vue | Aceptada |
| ADR-006 | Tema en dos ejes: modo × paleta, con contraste verificado | Aceptada |
| ADR-007 | Seis composiciones del sitio sobre un único modelo de contenido | Aceptada |
| ADR-008 | Preferencias del visitante como esquema plano proyectado a atributos | Aceptada |
| ADR-009 | Diagnóstico del protocolo: PROBE, PROBE_RESULT y FRAME_REJECTED | Aceptada |
| ADR-010 | Datos de negocio entre microfrontends: el host como fuente de verdad con revisiones | Aceptada |
| ADR-011 | Composición personalizada por piezas, sin reglas propias | Aceptada |

Para añadir una decisión: nuevo objeto en `adr.ts` con el siguiente id, actualizar este índice y, si un proyecto la cita, referenciarla en `decisions` (la prueba de contenido comprueba que el ADR citado existe).
