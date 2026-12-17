# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Las versiones son del ecosistema completo; el protocolo postMessage tiene su propia versión (`PORTFOLIO_MESSAGE_VERSION`, sigue en 2).

## [Sin publicar] — 2026-12-16

### Añadido (séptima entrega · evidencia de ingeniería)

- **Flujo de arquitectura interactivo** en el hero (`components/home/ArchitectureFlow.tsx`), en lugar del diagrama de capas: usuario → frontend → servicios → datos → integración → otros sistemas. Cada nodo muestra responsabilidad, contrato hacia el siguiente y, cuando el CV lo respalda, el criterio. Se recorre solo una vez al entrar en pantalla (nunca en bucle ni con movimiento reducido) y a mano en cualquier momento.
- **SDK Playground** (`/sdk-playground`): componente de formulario propio con contrato tipado, props configurables, validación por change/blur/submit, estados de envío, éxito y error, tiempo de espera, reintento, registro de eventos y el snippet de uso con las props actuales. Rotulado como demostración; no reproduce el SDK corporativo.
- **ADRs explorables** en /architecture: índice, registro completo y vista «Comparar alternativas» (opción elegida frente a las descartadas). La URL sigue la selección (`#adr-00x`).
- **«Cómo tomo decisiones»** en Liderazgo técnico: contexto, restricciones, alternativas, decisión y límites, con el texto real de ADR-001.
- Enlace a GitHub (repositorio público de este portafolio) en contacto.

### Cambiado (séptima entrega)

- El resumen del perfil pasa a primera persona.
- Angular deja de compartir capa con la especialidad: en «Stack con evidencia» figura como frontend complementario, fuera de la fortaleza principal.
- Menos repetición del stack: el diagrama de capas del hero se sustituye por el flujo y los dominios de ingeniería de la portada ya no repiten tecnologías.
- Movimiento que explica: la línea de la trayectoria se completa con el scroll (scroll-driven animations, sin JS) y las filas de proyectos muestran su stack y un acento al pasar el cursor o enfocar. Sin librerías de animación nuevas: CSS con transform y opacity.

### Cambiado (sexta entrega · posicionamiento)

- **Jerarquía de especialización** alineada con el CV y la carta: React · Next.js · TypeScript · Frontend Architecture como especialización principal; Atomic Design, SDKs, Form.io y Prismic como arquitectura y plataformas; Java, Spring Boot, Node.js, REST y Service Bus como backend e integración; Oracle, SQL, PL/SQL y MongoDB como datos; **Angular · Node.js · Microfrontends como experiencia complementaria** (antes «Segunda especialidad»).
- **Laboratorios como demostraciones técnicas**: cada ficha lleva la etiqueta «Demostración técnica» y, aparte, la experiencia documentada con la tecnología (`lib/lab-relation.ts`). El laboratorio Angular pasa a experiencia complementaria.
- **Portada orientada a quien contrata**: presentación → proyectos profesionales → experiencia → liderazgo y arquitectura → dominios de ingeniería → demostraciones → tecnologías → contacto. Los accesos del hero llevan a Proyectos, Cockpit, Arquitectura y Laboratorios.
- Posicionamiento del perfil reescrito con los términos del CV (SDKs y librerías internas, integración, backend y datos).
- **Integración entre cores**: la ficha muestra el flujo de información paso a paso (conceptual, sólo con piezas documentadas).
- Conteo unificado: «cinco aplicaciones (host Next.js y cuatro microfrontends)» en lugar de «cinco frameworks».
- **Apariencia predeterminada sobria**: los efectos pasan a «Sutiles» por defecto (sin retícula, luz ambiental ni desencriptado de títulos); «Completos» sigue disponible en Configuración y en el personalizador.

### Seguridad (sexta entrega)

- El PDF del CV publicado ya no contiene nombres, teléfonos ni correos de las referencias laborales: se redactan del contenido del PDF y se sustituyen por «Referencias laborales disponibles a solicitud». Las versiones anteriores del PDF siguen en el historial de git.

### Cambiado (quinta entrega · fluidez)

- **Vista previa dual bajo demanda**: /settings ya no carga dos copias del sitio al abrirse. Se activan con «Cargar vista previa», la segunda espera a la primera y «Detener» las descarga. Con producción, /settings pasa de 128 a 43 peticiones, de ~6 900 a ~1 500 nodos DOM y de 13 a 7 MB de heap; en desarrollo dejaba de responder (hasta 60 s) porque cada iframe compilaba rutas en paralelo.
- **Modo incrustado** (`data-embedded`, fijado por el script de tema cuando la página está dentro de un iframe): las vistas previas de /settings y /responsive no pintan fondo ambiental, personalizador, scramble, foco del puntero ni animaciones.
- **Estado de carga por ruta** (`app/loading.tsx`): al pulsar un enlace aparece un esqueleto al instante en lugar de dejar la página congelada mientras llega la siguiente.
- Efectos más baratos: el revelado progresivo ya no anima `filter: blur` (sólo opacity y transform) y la entrada de página dura `--motion-base`; la aurora usa focos radiales sin `filter: blur(90px)`; con burbujas o aurora, la cabecera y la barra flotante prescinden de `backdrop-filter`, que se recalculaba en cada fotograma.

### Añadido (cuarta entrega)

- **Personalizador**: elegir Personalizado abre un panel flotante (Popover API, no modal) que sigue abierto al navegar. Agrupa estructura, estilo (modo, paleta, tipografía, radios, densidad, sombras), movimiento y efectos. **Aleatorio** compone una combinación coherente de diseño, tema, tipografía, movimiento y efectos sin tocar la accesibilidad; **Deshacer** vuelve a la anterior. Un lanzador flotante lo reabre.
- **Fondo ambiental** (`data-ambient`): degradado, burbujas o aurora detrás del contenido, sólo CSS, derivados de la paleta activa y quietos con movimiento reducido.
- **Detalles** (`data-accent`): titulares en degradado (dos colores de texto AA) o halo de la paleta en tarjetas interactivas.
- `setMany` en el proveedor de configuración y `withViewTransition`, que agrupa configuración y tema en una sola View Transition.

### Corregido (cuarta entrega)

- Las tarjetas con `view-transition-name` se pintaban encima del panel durante la animación.
- Con titulares en degradado, el efecto scramble mostraba el carácter real y el glifo a la vez (`background-clip: text`).
- El personalizador quedaba en blanco al desactivar las animaciones: el foco de una opción desplazaba el propio panel (`overflow: hidden` sigue siendo un contenedor de scroll y las radios se posicionaban respecto a él). Ahora usa `overflow: clip` y cada radio queda dentro de su etiqueta. Se añade un pie fijo con «Listo» y Esc cierra el panel desde cualquier punto.

### Añadido (tercera entrega)

- **Nueve composiciones**: a las seis estrategias se suman **G · Terminal** (monoespaciada, sin radios, navegación como rutas), **H · Split Profile** (identidad fija a la izquierda, contenido a la derecha) y **★ Personalizado**, que combina navegación (`nav`), cabecera (`header`) y portada (`home`) de las demás sin CSS propio (ADR-011). Nuevo ajuste global `width` (76 / 96 rem).
- El layout elegido pasa al primer lugar del selector (reordenación visual con `order`, animada con View Transitions; el orden del DOM y del teclado no cambia).
- **Tooltips** CSS (`data-tip`) en los controles de sólo icono: cabecera, barra lateral, navegación flotante, selector de tema, zoom y pasos de diagramas, lightbox. Aparecen con hover (puntero fino) o foco de teclado y entran con `@starting-style`.

### Cambiado (tercera entrega)

- Configuración: se elimina la sección de persistencia (exportar, importar, enlace); «Restaurar» y el contador de cambios pasan a la barra de secciones. El estado aplicado en `<html>` es un panel plegable de atributos (sólo desde tablet), que resalta lo que difiere del preset.
- Móvil: la vista previa dual, el panel de atributos, las etiquetas `data-*` y el inspector postMessage de los laboratorios se ocultan bajo 768 px.
- Laboratorios React y Angular con tono de portafolio: Demo · Estado en vivo · una línea de decisión; contexto, trade-offs y código quedan plegados.

### Corregido (tercera entrega)

- Acentos corruptos (doble codificación) en la página de Configuración.
- Objetivo táctil del enlace de contacto en la portada Bento (WCAG 2.5.8).
- Prueba de Angular que contaba diez secciones del frame (son once desde «Intercambio»).

### Añadido (segunda entrega)

- **Angular ↔ React** (`/lab/integration`): las dos aplicaciones editan el mismo registro a través del host. Mensajes aditivos `RECORD_PUSH` y `RECORD_STATE` (`packages/contracts/src/records.ts`), validación de reglas en el host, bloqueo optimista por revisión, conflictos visibles, enlace cortado con entrega pendiente y persistencia en sessionStorage. Sección «Intercambio» en ambos frames (Reactive Forms + signals en Angular; formulario controlado en React). ADR-010.
- **Configuración**: vista previa en vivo con dos laptops (modo claro y oscuro a la vez) que reflejan cada ajuste sin recargar; parámetro `?preview-theme=` que fija el modo sólo en ese documento.
- **Preset por defecto** explícito: cada opción marca su valor por defecto, contador de ajustes distintos y «Restaurar preset por defecto» que también devuelve modo (sistema) y paleta; pruebas de `DEFAULT_SETTINGS`.
- **Oracle** (`/engineering/oracle`) y **MongoDB** (`/engineering/mongodb`) en páginas propias; `/engineering/data` pasa a índice. MongoDB añade reglas de modelado, índices, TTL y agregación (fragmentos ilustrativos) y enlaza el caso real del Cockpit.
- Inventario de asistentes de IA en `/ai-workflow`, limitado a lo que consta en el código revisado y en este repositorio.
- Acceso directo a **Responsive Lab** en la cabecera.

### Cambiado

- Las tarjetas de layout de Configuración muestran sólo miniatura y cabecera (la descripción pasa a `title`).

- **Cockpit** (`/cockpit`) pasa a documentar un caso real en lugar de ser un panel de simulación: la consola de ingeniería del propietario (React, BFF Express, MongoDB, microservicio Spring Boot con arquitectura limpia sobre funciones PL/SQL de Oracle, Azure DevOps en sólo lectura y flujo de IA con especificación, rama aislada, build, pruebas, Postman, quality gate y revisión humana). Incluye diagrama de capas explorable, recorrido de una petición, máquina de estados del flujo de IA, evaluador del quality gate, controles y limitaciones. Sin nombres del cliente, de sistemas, de funciones PL/SQL, rutas, datos ni código privado.
- El monitor del ecosistema del portafolio (los 11 módulos anteriores) se conserva en `/lab/monitor`.
- `/ai-workflow` enlaza al caso profesional del Cockpit.

### Añadido

- `packages/content/src/cockpit-case.ts`: datos del caso y reimplementación de las reglas del quality gate (`evaluateGate`), con pruebas, incluida una que falla si aparece un nombre privado del proyecto o del cliente.

## [Sin publicar] — 2026-12-14

### Añadido

- **Composiciones del sitio** (ADR-007): editorial, workspace, bento, minimal, corporativa e inmersiva, descritas por el contrato `LayoutStrategy`. Cambiar de composición no desmonta `<main>` ni reinicia un microfrontend abierto.
- **Centro de Configuración** (`/settings`, ADR-008): composición, modo y 8 paletas, tipografía, densidad, radios, sombras, velocidad de animación, efectos, reducción de movimiento, contraste alto, escala de texto, foco reforzado, transiciones, diagramas, modo de inspección y modo lectura. Exportar e importar JSON con validación estricta, enlace compartible (`?cfg=`) con vista previa antes de guardar, restablecer.
- Esquema de preferencias en `@portfolio/contracts` (`settings.ts`): validación, codificación base64url, script previo al pintado generado desde el esquema.
- Navegación jerárquica: barra lateral por grupos (workspace), panel de contexto, índice desplegable, cápsula flotante (inmersiva), barra de contacto (corporativa).
- **Cockpit de ingeniería** (`/cockpit`), 11 módulos: System Overview, Microfrontend Control Center, Event Stream, Contract Inspector, Theme Synchronization, Performance Monitor, Error Simulator, Component Inspector, Responsive Inspector, Architecture Explorer y Quality Center.
- Protocolo (aditivo, ADR-009): `appearance` opcional en HOST_READY/THEME; mensajes PROBE, PROBE_RESULT y FRAME_REJECTED; `explainHostToFrameRejection`.
- `useFrameBridge`: métricas medidas (handshake, RTT, enviados, recibidos, rechazados por host y frame, descartados), partición simulada, envío de mensajes crudos, sondas, descarga real del frame.
- **React Engineering Lab** (`apps/React`): 7 secciones con Preview / Inspector / Implementación — componentes, estado (Context frente a store externo), rendimiento medido con Profiler y virtualización, resiliencia, formularios con esquema tipado, arquitectura generada desde `src/`.
- **Angular Enterprise Lab** (`apps/Angular`): 10 secciones como rutas lazy — componentes, signals, inyección de dependencias, RxJS, formularios reactivos, routing y guards, dashboard; 108 pruebas, incluida una que falla si un extracto de código deja de existir en su archivo.
- **Design System Explorer** (`/design-system`): tokens con valor calculado en vivo y su proyección a Tailwind y Bootstrap extraída de los puentes; galería de 11 componentes y patrones con props en vivo y notas de accesibilidad.
- **IA en el flujo de trabajo** (`/ai-workflow`): reglas de uso y un caso documentado (propuesta, problemas encontrados, cambios, validación, decisión).
- `pnpm quality` (`scripts/quality-report.mjs`): ejecuta pruebas y lint y escribe `docs/testing/quality-report.json`.
- `/llms.txt` generado desde el modelo de contenido; nodo JSON-LD `WebSite`; rutas nuevas en el sitemap.
- Documentación: AGENTS.md, docs/architecture/, docs/audit/, docs/decisions/, docs/testing/QUALITY_REPORT.md; ADR-007, ADR-008 y ADR-009.

### Cambiado

- Portada: textos genéricos sustituidos por enunciados concretos y respaldados («Problema, decisión y evidencia, proyecto por proyecto», «Cada tecnología, con la organización donde se usó»…); el enfoque de trabajo enlaza a evidencia (proyecto SURA, laboratorio React, dominio backend).
- Navegación principal: React y Angular como accesos propios, Cockpit en la navegación primaria; Design System, IA, Configuración en la secundaria.
- tokens.css responde a las preferencias del visitante (densidad, radios, sombras, tipografía, escala de texto, movimiento, contraste, foco).
- Las transiciones de tema y los efectos decorativos respetan las preferencias de movimiento y efectos además de `prefers-reduced-motion`.
- Pruebas E2E: recorren las secciones que declara cada frame en lugar de asumir «Casos técnicos»; nuevas rutas en el barrido de overflow y en axe; axe espera también a las animaciones finitas antes de medir contraste.
- Turborepo: el build del host incluye en su hash el informe de calidad y los `package.json` del monorepo que lee en build.

### Corregido

- Angular: los hijos de `.d-grid` tomaban el ancho de un `<pre>` y desbordaban 205–623 px entre 320 y 768 px.
- Portada a 320 px: un tooltip centrado ensanchaba el documento 25 px (`overflow-x: clip` en `<main>`).
- E2E Svelte: la prueba buscaba la etiqueta «Buscar por código o cliente», que no existe (es «… o proyecto»).
- Accesibilidad (axe): nombre accesible de los nodos del mapa Full Stack alineado con su texto visible (WCAG 2.5.3); `<dl>` del Contract Inspector con grupos válidos; regiones desplazables enfocables por teclado (Design System, Configuración, Cockpit, laboratorio React).
