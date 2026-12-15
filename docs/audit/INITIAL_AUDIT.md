# Auditoría inicial

Estado del monorepo antes de esta evolución (2026-12-14), contrastado con la revisión recibida. Alcance excluido por decisión del propietario: envío masivo de CV y automatización de postulaciones.

## Línea base verificada

- `pnpm build` del monorepo completo: 7/7 tareas, código de salida 0.
- Pruebas existentes en verde (contratos, contenido, contraste de tokens, Vue, Angular).
- Protocolo postMessage v2 con validación de origin, source y esquema, handshake con reintentos, latido y desconexión.

## Hallazgos

| Área | Hallazgo | Impacto |
|------|----------|---------|
| Contenido | Títulos y entradillas genéricos en la portada («lo que domino, y dónde lo he aplicado», «estructura antes que volumen», «historias técnicas», «recorrido de una solución») | Restan credibilidad; no aportan evidencia |
| Composición | Un único layout; no existía separación entre contenido y composición | No se podían ofrecer presentaciones alternativas sin duplicar contenido |
| Configuración | Sólo modo y paleta; sin densidad, tipografía, contraste, escala de texto ni movimiento configurable; sin exportar/importar/compartir | Accesibilidad y personalización limitadas |
| Jerarquía | React y Angular, las dos especialidades, no tenían más peso que Vue o Svelte en la navegación | El perfil no se leía en la estructura del sitio |
| React lab | Tres secciones (visión, casos, arquitectura) con demos útiles pero sin inspector de props/eventos ni mediciones comparativas | Profundidad inferior a la especialidad declarada |
| Angular lab | Tres secciones; signals, DI, RxJS y formularios presentes pero sin laboratorio interactivo por tema | Ídem |
| Observabilidad | El bus de `/lab/[framework]` mostraba mensajes de un frame; no había vista del ecosistema, latencias, rechazos ni simulación de fallos | La integración, el punto fuerte de la arquitectura, no era observable |
| Design System | Documentado en Markdown, sin explorador navegable | Los tokens no se podían inspeccionar en vivo |
| IA | Sin sección; la revisión pedía tratarla sin promoción de proveedores y con revisión humana | — |
| Repositorio para agentes | Sin AGENTS.md ni llms.txt; ADR sólo en código | Más coste de contexto para cualquier agente |
| SEO | Person y ProfilePage presentes; faltaba WebSite | Menor |
| Calidad | Resultados de pruebas sólo en docs/TESTING.md (texto manual) | No había un informe generado que la interfaz pudiera mostrar sin riesgo de desactualizarse |

## Decisiones de alcance

- Mantener el stack (sin MUI; Bootstrap sólo en Angular; sin dependencias nuevas).
- Extender el protocolo de forma aditiva, sin subir su versión.
- Ningún indicador del Cockpit sin una fuente medible; simulaciones rotuladas.
