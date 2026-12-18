# Respuesta: qué se implementó y cómo está conformado el proyecto

Fecha: 2026-12-17 · Rama: `master`

Este documento responde a la propuesta «Portfolio Experience OS». Resume en qué estado quedó el monorepo, qué se construyó en esta entrega, cómo se verificó y qué partes de la propuesta no se implementaron, con el motivo de cada una.

---

## 1. Contexto general

El portafolio es un **monorepo pnpm + Turborepo** con cinco aplicaciones independientes y paquetes compartidos. Cada aplicación se despliega en su propio proyecto y dominio de Vercel. **Se siguen usando los mismos cinco; no se creó ningún proyecto, despliegue ni dominio nuevo.**

| Aplicación | Carpeta | Tecnología | Dominio | Papel |
| --- | --- | --- | --- | --- |
| Core (host) | `apps/core` | Next.js 16 · React 19 · Tailwind 4 | portafolio-eight-eta-54.vercel.app | Experiencia principal, contenido profesional, orquestación de los microfrontends, Workspace y recorridos guiados |
| React Lab | `apps/React` | React 19 · Vite 8 · Tailwind 4 | portafolio-react-kohl.vercel.app | Ingeniería de componentes, estado, rendimiento, resiliencia y formularios |
| Angular Lab | `apps/Angular` | Angular 22 · Bootstrap 5.3 | portafolio-angular-liart.vercel.app | Arquitectura empresarial: Signals, DI, RxJS, formularios reactivos y rutas |
| Vue Lab | `apps/vue` | Vue 3.5 · Vite | portafolio-vue-two.vercel.app | Composition API, composables y reactividad |
| Svelte Lab | `apps/svelte` | Svelte 5 · Vite | portafolio-svelte-rose.vercel.app | Runes, snippets, virtualización y transiciones |

### Paquetes compartidos

| Paquete | Responsabilidad |
| --- | --- |
| `packages/contracts` | Contratos tipados host ↔ microfrontend: postMessage v2 con validación de esquema, origin y source; tema y paletas; configuración del visitante; registro compartido y **(nuevo) Experience Engine** |
| `packages/content` | Modelo de contenido profesional centralizado: perfil, experiencia, proyectos, ADRs y laboratorios. Separa lo profesional de lo demostrativo |
| `packages/design-tokens` | Tokens CSS comunes a los cinco frameworks y puentes para Tailwind y Bootstrap |
| `packages/onboarding` | **(nuevo)** Motor de recorridos guiados independiente del framework |

### Otros directorios

- `e2e/`: pruebas de navegador con playwright-core: integración, overflow, escenarios, axe, Web Vitals y **(nuevo) Workspace**.
- `docs/`: arquitectura, contratos, despliegue, design system, seguridad, testing, auditorías y ADRs.
- `.github/workflows/ci.yml`: integración continua.

### Cómo se integran las aplicaciones

El core es el host. Cada laboratorio se carga en un `<iframe>` con `sandbox` y completa un handshake:

1. El frame envía `FRAME_READY`.
2. El host responde `HOST_READY`, que lleva el tema, la paleta y la apariencia.

Después, ambos lados intercambian mensajes tipados y versionados (`THEME`, `NAVIGATE`, `ROUTE`, `RESIZE`, `FRAME_PING`/`FRAME_PONG`, `FRAME_ERROR`, etc.):

- Cada mensaje se valida en ambos sentidos: canal, versión, esquema, `origin` y `source`.
- Cada laboratorio solo acepta al host autorizado en `VITE_PORTFOLIO_HOST_ORIGIN`.
- El host solo incrusta los orígenes de `NEXT_PUBLIC_FRAME_URL_*` (CSP `frame-src`).

### Incidencia previa resuelta en esta sesión

La publicación de ATLAS en el dominio de React había sustituido el laboratorio React y roto `/lab/react` («Microfrontend no disponible»).

- Se restauró `apps/React` al último estado que publicaba el laboratorio (commit `e6b49cb`). Se verificó que los cinco dominios responden 200 y que React vuelve a autorizar al host.
- El código de ATLAS no se ha perdido: sigue en el historial de git (`f82f448`, `5c8f6be`, `1de43dd`).

---

## 2. Qué se implementó en esta entrega

La propuesta recomendaba empezar por **Experience Engine, Personalization Engine y Onboarding Engine**. Eso es lo que se construyó, integrado en el host y sin tocar el código de los cuatro laboratorios.

### 2.1 Experience Engine: el Workspace (computadora virtual)

**Ruta:** `/workspace`. Está enlazada en la navegación secundaria, en el sitemap y desde cada laboratorio con «Abrir en Workspace».

**Ventanas de navegador (`BrowserWindow`)**

Cada ventana es un microfrontend real, conectado con su propio puente postMessage (el mismo `useFrameBridge` del laboratorio). Incluye:

- Botones **atrás / adelante / recargar**. El historial se construye con los `ROUTE` que anuncia el frame: «atrás» envía `NAVIGATE` a la sección anterior y descarta el «adelante» como haría un navegador.
- **Barra de direcciones editable** que acepta:
  - el nombre de la app (`react#forms`);
  - la URL de un microfrontend autorizado;
  - cualquier otra URL https, que **no se incrusta**: se ofrece abrirla en una pestaña nueva. No se intenta saltar `X-Frame-Options` ni la CSP de otros dominios.
- **Pantalla completa** (Fullscreen API), **abrir el dominio original** y **cerrar**.
- Estado de conexión y error aislado por ventana, con «Reintentar» y «Abrir fuera».

**Pestañas**

- Hasta 8 pestañas. Las que no están visibles quedan **suspendidas**: no tienen iframe, y se reconectan al mostrarlas, en la sección donde estaban.
- Con el máximo alcanzado, se reutiliza la pestaña oculta más antigua.

**Distribuciones**

- **Una**, **Dividida** (2), **Cuadrícula** (hasta 4) y **Flotante** (imagen en imagen).
- Al cambiar de distribución se conservan las pestañas visibles y los huecos se rellenan con las ocultas.

**Dispositivo y zoom**

- Dispositivos simulados: escritorio (ancho del panel), tablet (820 px) y móvil (390 px).
- Zoom del 50 % al 125 %, aplicado con `transform: scale` sin alterar el ancho CSS que ve el frame.

**Paneles auxiliares**

- **Comparación:** con dos o más apps visibles aparece un panel con el enfoque y las capacidades documentadas de cada laboratorio. El contenido sale de `@portfolio/content`, no se inventa.
- **Architecture Inspector:** para cada app montada muestra:
  - origen, estado del handshake y sección activa;
  - tiempo de handshake y RTT del latido;
  - mensajes válidos, enviados y rechazados;
  - preferencias propias activas.

  Todo se mide en el navegador del visitante; no hay cifras estimadas.

**Persistencia:** la sesión (pestañas, distribución, dispositivo, zoom, foco e historial) se guarda en `localStorage` y se sincroniza entre pestañas del navegador.

**Rendimiento:**

- Nunca se montan más iframes que paneles visibles (máximo 4).
- Las pestañas ocultas no consumen recursos.
- Nada de esto se carga fuera de `/workspace`.

### 2.2 Personalization Engine: preferencias por aplicación

El modelo tiene tres niveles, de menor a mayor precedencia:

1. **Global:** modo, paleta y apariencia del Configuration Center ya existente (`/settings`).
2. **Aplicación:** sobrescrituras parciales por microfrontend (modo, paleta, densidad, radios, tipografía, movimiento y contraste). «Heredar» elimina el campo, así que nunca compiten dos fuentes por el mismo valor.
3. **Sesión:** el estado del Workspace descrito arriba.

La resolución vive en `resolveAppPreferences` (contracts). Las preferencias se aplican al frame por el contrato `THEME`/`HOST_READY` ya existente, de modo que no hizo falta cambiar los laboratorios. Se aplican tanto en el Workspace como en `/lab/<app>`: el host conserva su tema y solo cambia la app afectada.

**Panel «Preferencias»**

- Editor por app, con el valor heredado visible en cada opción.
- «Restablecer esta app» sin afectar a las demás, y «Restablecer todas».
- **Perfiles con nombre** (hasta 5): guardar, aplicar y eliminar.
- **Exportar e importar JSON** con validación estricta: campos desconocidos o valores no admitidos se rechazan con un motivo legible.
- **Enlace compartible** `/workspace?xp=…` (base64url):
  - Incluye preferencias por app y distribución, pero **nunca los perfiles**.
  - El historial de cada pestaña viaja recortado a la sección actual.
  - Al abrirlo se pide confirmación («Aplicar / Descartar»).
  - Un enlace inválido se ignora con aviso.
- «Vaciar sesión».

### 2.3 Onboarding Engine: recorridos guiados opcionales

**Paquete `@portfolio/onboarding`**, independiente del framework:

- `schema.ts`: recorridos declarativos (ruta, selector, título, texto, ancho mínimo). Las rutas y los selectores se validan contra listas cerradas de caracteres.
- `engine.ts`: máquina de estados (`start`, `next`, `prev`, `skip`, `dismiss`, `reset`), pasos condicionados por el ancho del viewport y progreso versionado mediante un adaptador de almacenamiento inyectable.
- `content.ts`: dos recorridos.
  - **Soy reclutador** (5 min): perfil, experiencia, proyectos, CV y contacto.
  - **Soy desarrollador** (15 min): microfrontends, laboratorio en vivo, Workspace, contrato, ADRs y design system.

**Adaptador React en el core** (`components/onboarding/Onboarding.tsx`):

- En la primera visita aparece una **tarjeta descartable**, no modal: «Explora a tu manera». Una vez cerrada no vuelve a aparecer sola. Se reabre desde «Recorridos guiados» (`/?recorridos`).
- Cada paso navega a su ruta, localiza y resalta el elemento, y lo trae a la vista (respeta `prefers-reduced-motion`).
- Se muestra en un **diálogo no modal** con «Anterior / Siguiente / Salir», foco gestionado y `Escape` para salir.
- Si un elemento no existe en la composición de portada elegida, el paso se muestra centrado en lugar de fallar.

No hay recorrido de «IA y MCP» porque ese laboratorio no existe: el contenido no anuncia funcionalidades sin construir.

### 2.4 Cambios en código existente (mínimos y retrocompatibles)

- `useFrameBridge`: nueva opción `onRoute`, aditiva.
- `FrameHost`: aplica las preferencias propias de la app y enlaza «Abrir en Workspace».
- `contracts/settings.ts`: la codificación base64url se movió a `base64url.ts` para compartirla, sin cambio de comportamiento.
- `layout.tsx` monta `<Onboarding />` dentro de `Suspense`.
- `config/site.ts` añade «Workspace» y «Recorridos guiados»; `sitemap.ts` añade `/workspace`.
- `next.config.ts` incluye el nuevo paquete en `transpilePackages`.
- **El protocolo postMessage no cambió de versión** y **los cuatro laboratorios no se modificaron**.

### Archivos nuevos

```
packages/contracts/src/base64url.ts
packages/contracts/src/experience.ts          # modelo, validación, operaciones puras, URL compartible
packages/contracts/src/experience.test.ts
packages/onboarding/                          # package.json, tsconfig, src/{schema,engine,content,index}.ts + tests
apps/core/src/app/workspace/page.tsx
apps/core/src/components/workspace/{Workspace,BrowserWindow,AppPreferences}.tsx
apps/core/src/components/workspace/experience-store.ts
apps/core/src/components/onboarding/Onboarding.tsx
e2e/src/workspace.mjs                         # pnpm --filter @portfolio/e2e workspace
respuesta.md
```

---

## 3. Verificación (comandos reales)

| Comprobación | Resultado |
| --- | --- |
| `vitest` en `@portfolio/contracts` | 45/45 (incluye las nuevas pruebas del Experience Engine) |
| `vitest` en `@portfolio/onboarding` | 6/6 (esquema del contenido, recorrido completo, pasos por viewport, progreso corrupto, suscriptores) |
| `tsc --noEmit` en core, contracts y onboarding | Sin errores |
| `eslint` en los archivos nuevos y modificados del core | Sin errores ni avisos. Solo persiste un aviso previo en `ConfigurationCenter.tsx` (variable sin usar), ajeno a esta entrega |
| `next build` del core | Correcto; `/workspace` se prerenderiza como estático |
| `e2e/src/workspace.mjs` (navegador real: core + React, Vue y Svelte en local) | **35/35**: handshake en el Workspace, barra de direcciones, atrás/adelante, dominio externo no incrustado, pantalla dividida, comparación, inspector, modo propio de Vue sin afectar a React ni al host, persistencia tras recargar, exportación, importación inválida, cuadrícula, flotante, enlace compartido válido e inválido, «Abrir en Workspace», 375 px sin desbordamiento, recorridos (inicio, avance, navegación, Escape, no reaparición, reapertura), sin errores de consola |
| `e2e/src/integration.mjs react vue svelte` (regresión del laboratorio) | **57/57** |

**Aviso de Next.js:** durante el build, Next.js 16.4.0 avisa de una vulnerabilidad conocida en esa versión y recomienda actualizar. No se cambió la versión porque las reglas del repositorio piden no sustituir versiones arbitrariamente. Conviene evaluar la actualización como tarea aparte.

---

## 4. Lo que no se implementó y por qué

| Fase de la propuesta | Estado | Motivo |
| --- | --- | --- |
| 1. Experience Engine | **Implementada** | Ver 2.1 |
| 2. Personalization Engine + Onboarding | **Implementada** | Ver 2.2 y 2.3. Las preferencias se guardan en `localStorage` (y la URL para compartir), no en IndexedDB ni en cookies: el volumen es pequeño y no hay lectura en servidor |
| 3. AI Engineering (gateway, streaming, tool calling, RAG) | Pendiente | Requiere claves de un proveedor de modelos, un backend como frontera de confianza y control de costes. Encaja como funciones del propio proyecto core (sin proyecto ni dominio nuevos), pero necesita tu cuenta y presupuesto del proveedor |
| 4. MCP Ecosystem (cliente, servidores, Tool Explorer) | Pendiente | Depende de la fase 3 y de un entorno aislado para ejecutar herramientas. No se muestra como hecho en ninguna parte del sitio |
| 5. Full Stack Labs (API Playground, WebSockets, bases de datos, eventos) | Pendiente | Necesita persistencia. Una base de datos encaja en un proyecto existente, pero requiere configurarla con tu cuenta |
| 6. Calidad y observabilidad (OpenTelemetry, CI/CD) | Parcial previa | Ya existían pruebas unitarias, E2E, axe, Web Vitals y CI. En esta entrega se añadieron pruebas, no telemetría |
| Mensajes `WORKSPACE_*`/`ONBOARDING_*` en el protocolo | No necesarios | El Workspace y los recorridos viven en el host: los frames no necesitan saber que están en un Workspace. Las preferencias por app viajan en el `THEME` existente, que ya está validado y versionado |
| Adaptadores de onboarding para Angular, Vue y Svelte | No necesarios | Los recorridos se presentan desde el host, por encima de los iframes. El motor es agnóstico y admite un adaptador por framework si algún día un laboratorio necesita su propio recorrido interno |
| `apps/ai-lab`, `apps/api-lab`, `apps/mcp-gateway` | No creados | Serían proyectos, despliegues o dominios nuevos de Vercel, lo que contradice la condición vigente de mantener exclusivamente los cinco actuales |

---

## 5. Cómo probarlo

```bash
pnpm install
pnpm dev                                      # core :3000, React :3001, Vue :3002, Svelte :3003, Angular :3004
# http://localhost:3000/workspace  ·  http://localhost:3000/?recorridos
pnpm --filter @portfolio/contracts test
pnpm --filter @portfolio/onboarding test
pnpm --filter @portfolio/e2e workspace        # con el ecosistema en ejecución
```

En producción, tras el despliegue del core: `https://portafolio-eight-eta-54.vercel.app/workspace`.

---

## 6. Laboratorios de ingeniería: etapa 0 (línea base de calidad)

Primera etapa del plan aprobado para convertir los microfrontends en laboratorios (React > Angular > Vue > Svelte). Objetivo: corregir los fallos detectados en la auditoría y dejar pruebas automatizadas en las cuatro apps antes de construir encima.

### 6.1 Fallos corregidos

| App | Fallo | Corrección | Prueba que lo cubre |
| --- | --- | --- | --- |
| React | El formulario por pasos necesitaba dos clics en «Siguiente» cuando el correo aún no se había comprobado (modo «avanzar») o la comprobación estaba en curso | `useForm.validateFields` es asíncrono: sin errores síncronos, espera a la validación remota (sin debounce) y resuelve con los campos bloqueados. El botón muestra «Comprobando…» y se deshabilita mientras tanto. Los errores remotos vigentes ya no se borran al revalidar | `regressions.test.tsx` (un solo `validateFields` avanza; no se consulta la red si hay errores síncronos) |
| React | El Popover volvía a registrar sus listeners de `document` en cada render del padre (`setOpen` cambiaba de identidad) | `useEffectEvent` (estable en React 19.2): los listeners se registran una vez por apertura y leen siempre las props actuales | `regressions.test.tsx`. Se comprobó que la prueba **falla** con el código anterior y pasa con el nuevo |
| React | La lista virtual podía calcular una ventana vacía si la lista se acortaba con un `scrollTop` antiguo | `visibleRange` acota el desplazamiento al máximo posible | `baseline.test.ts` |
| Angular | El laboratorio de DI creaba un `Injector` hijo en cada cambio y nunca lo destruía | El `effect` destruye el injector anterior (y la vista que lo usa) con `onCleanup`, también al salir de la página. El fragmento de código mostrado se actualizó con el código real (`code-excerpts.spec.ts` lo verifica) | `pages.smoke.spec.ts` (el injector 0 se destruye al cambiar de provider; el 1, al destruir la página) |
| Angular | Con el flujo del dashboard en pausa, el contador «summary$ emisiones» seguía subiendo | `distinctUntilChanged()` tras `scan`: en pausa no hay emisión ni recálculo | `deploy-metrics.spec.ts` (la prueba anterior esperaba las emisiones repetidas; ahora documenta el comportamiento correcto) |
| Vue | «Descartar borrador» no descartaba: el borrador se volvía a guardar 300 ms después | `useLocalStorage.clear()` evita que la reasignación del valor inicial dispare el autoguardado | `composables.test.ts` |
| Vue | «Borrador guardado» aparecía al escribir, antes de guardar | El composable expone `pending` y `savedAt`, que solo cambia tras escribir de verdad en `localStorage` | `composables.test.ts` |

**Revisados y descartados como fallo:**

- `LocalNote` aparece dos veces en el laboratorio de estado de React a propósito: muestra el estado local en cada columna de la comparación.
- El texto «Siete laboratorios» de Angular coincide con las siete rutas de laboratorio.

### 6.2 Decisión: build de React con perfilador

React se compila en producción con `react-dom/profiling` porque el laboratorio de rendimiento mide con `<Profiler>`, que en el build normal no invoca `onRender`. Se midió su coste real compilando ambas variantes:

| Variante | Chunk principal (gzip) |
| --- | --- |
| Con perfilador (actual) | 82,8 KB |
| Sin perfilador | 77,4 KB |

Se mantiene: 5,4 KB a cambio de mediciones reales en el sitio desplegado. Se documenta en lugar de ocultarlo.

### 6.3 Pruebas nuevas

- **React:** añadidos Vitest 5, Testing Library (react, dom, user-event) y jsdom; script `test`. Hay 13 pruebas: lógica pura (lista virtual, reductor del carrito, reintentos con backoff, esquema de alta) y regresiones de los fallos corregidos. No se añadió `jest-dom` porque no era necesario.
- **Svelte:** añadidos Vitest 5 y jsdom, en las mismas versiones que ya usa Vue. Hay 4 pruebas, incluido el montaje real de un componente compilado con runes (`mount` y `flushSync`). La condición de resolución `browser` solo se activa con Vitest y no afecta a dev ni al build.
- **Informe de calidad:** `pnpm quality` incluye ahora React y Svelte. El Quality Center del host lo lee en build.

### 6.4 Verificación

| Comprobación | Resultado |
| --- | --- |
| `pnpm quality` (contratos, contenido, contraste, cuatro frameworks y lint de todo el monorepo) | **8/8** |
| Pruebas por app | React 13/13 · Angular 109/109 · Vue 6/6 · Svelte 4/4 · contratos 45/45 · contenido 24/24 · contraste 20/20 |
| Builds de producción | React, Angular (prerender de 10 rutas), Vue, Svelte y core: correctos |
| Lint y tipos | `eslint` en React, `tsc` en Angular (app y specs), `vue-tsc` y `svelte-check` sin errores |

### 6.5 Próxima etapa

React, parte 1: Component Studio, Hooks Lab y comparación de estado con Context, Zustand, Redux Toolkit y TanStack Query. El laboratorio de IA real (etapa 3) empezará documentando sus variables de entorno y cómo configurarlas en Vercel, antes de escribir código.
