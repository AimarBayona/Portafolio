# ATLAS y COREPULSE: arquitectura final (Vite + Angular + Vercel Functions)

Estado: **validado con correcciones** (2026-12-17). Entrega 1 de ATLAS implementada y probada en local contra PostgreSQL; pendiente de Neon y del primer preview (§12).

## 1. Decisiones aprobadas

| Tema | Decisión |
|---|---|
| Despliegues | Exactamente los cinco proyectos y dominios actuales (core, React, Angular, Vue, Svelte). No se crea ningún proyecto, dominio ni despliegue adicional. |
| Backend | TypeScript en Vercel Functions dentro de los proyectos React y Angular existentes. Contratos desacoplados para poder migrar a Spring Boot más adelante (§6). |
| Persistencia | PostgreSQL administrado (Neon). |
| Frameworks | **Sin migraciones**: ATLAS sigue en Vite y COREPULSE en Angular con su build estático actual. Los presets de Vercel no cambian. |
| Laboratorios | Se transforman. Antes se creó la etiqueta `labs-v1` (§2). |
| Datos de demostración | Espacio aislado por visitante con caducidad de 24 h, aplicado en el backend (§5). |

## 2. Respaldo `labs-v1` (hecho y verificado)

- Etiqueta anotada `labs-v1` sobre el commit `263baec`, publicada en `origin`: `git ls-remote` la muestra.
- Verificación: un worktree aislado en la etiqueta contiene los 53 archivos de `apps/React/src`, los 91 de `apps/Angular/src` y `docs/` completo, sin diferencias con `master`. El historial se conserva entero.
- Recuperar un laboratorio: `git checkout labs-v1 -- apps/React` (o `apps/Angular`), o abrir la etiqueta en GitHub.

## 3. Hechos de la plataforma que condicionan el diseño

Comprobados en la documentación oficial (vercel.com/docs y neon.com/docs, 2026-12-16):

- **Funciones en proyectos que no son Next.js:** basta un directorio `api/` en la raíz del proyecto, que admite TypeScript. Vercel crea una función por archivo y recomienda enrutar las rutas relacionadas a una misma función.
- **Firma del handler:** el estándar web `export default { fetch(request) }` es el recomendado. Las rutas de `tsconfig` no se resuelven: el código compartido se importa con rutas relativas.
- **Plan Hobby:**
  - **máximo 12 funciones por despliegue** sin framework, 300 s de duración y Fluid compute activado por defecto;
  - **cron solo una vez al día**, con precisión de ±59 min;
  - una función sin uso durante semanas tarda al menos 1 s más en arrancar.
- **Monorepo:** el build puede leer fuera del Root Directory (opción «Include files outside the root directory», activa por defecto).
- **Neon, conexión:** desde funciones con Fluid compute recomienda `pg` con `Pool` y `attachDatabasePool` de `@vercel/functions`.
- **Neon, plan gratuito:**
  - 1 GB de almacenamiento por proyecto y 100 CU-hora al mes;
  - **se suspende tras 5 minutos inactivo**, sin opción de desactivarlo. La primera consulta tras la pausa tarda más; la documentación no da la cifra, así que se medirá en la primera entrega.
  - 5 GB de transferencia; si se superan, responde 402 hasta el siguiente ciclo.
- **No confirmado:**
  - Si una regla de rewrite con comodín traslada la ruta restante a la query de una sola función. Se prueba en el primer preview y el router acepta las dos formas (§4.1).
  - Si hace falta el host *pooler* de Neon. Se usará el pooler por seguridad.

## 4. Arquitectura

```
apps/React  (proyecto Vercel «React», preset Vite, sin cambios de preset)
├─ api/index.ts           ÚNICA función: router de /api/atlas/*  (1 de 12 funciones)
├─ api/cron.ts            limpieza diaria de espacios caducados (cron de Vercel)
├─ server/                código del backend (no es función: lo importa api/index.ts)
│  ├─ http/               router, ProblemDetail, cookies, rate limit, correlación
│  ├─ platform/           workspaces, sesiones, permisos, auditoría (común con COREPULSE)
│  └─ atlas/              casos, clientes, formularios, workflow, notificaciones, admin
├─ src/                   SPA React 19 (dominios: crm, cases, forms, workflow, identity, notifications, dashboard)
└─ vercel.json            rewrites: /api/atlas/:path* → /api/index ; SPA → /index.html (excepto /api)

apps/Angular  (proyecto Vercel «Angular», build estático actual, sin cambios de preset)
├─ api/index.ts           ÚNICA función: router de /api/pulse/*
├─ server-api/            backend COREPULSE (platform compartido + pulse)
├─ src/app/features/      operations, transactions, events, integrations, orchestration, topology
└─ vercel.json            rewrite actual «/(.*) → index.csr.html» pasa a excluir /api

packages/platform-server  workspaces, sesiones, permisos, auditoría, ProblemDetail (TS, lo importan ambos api/)
packages/atlas-contract   esquemas Zod + tipos + OpenAPI 3.1 generado (z.toJSONSchema)
packages/pulse-contract   ídem para COREPULSE
Neon PostgreSQL           esquemas platform, atlas y pulse; migraciones SQL versionadas
```

### 4.1 Funciones
- **Funciones por proyecto (límite Hobby: 12):**
  - React (ATLAS): **2**, `api/index.ts` (toda la API) y `api/cron.ts` (limpieza diaria).
  - Angular (COREPULSE): **1**, `api/index.ts`. No necesita cron propio: la limpieza de `platform` es común a los dos productos y la hace el cron de ATLAS (Hobby admite un cron diario por proyecto; no hace falta más).
  - core, Vue y Svelte: **0** (sin cambios).
- El router lee la ruta del parámetro de query que pasa el rewrite o, si Vercel conserva la URL original, de `pathname`. Las dos formas quedan cubiertas con pruebas, y el primer despliegue de preview decide cuál se usa.
- `pg.Pool` a nivel de módulo, más `attachDatabasePool` y la URL pooler de Neon (`DATABASE_URL`).
- **Desarrollo local sin la CLI de Vercel:**
  - un plugin de Vite monta el mismo handler `fetch` en `/api` dentro de `vite dev`;
  - Angular usa el `proxy.conf` de su dev-server hacia un proceso Node que importa el mismo handler.
  - En los dos casos la base de datos es el PostgreSQL 18 local.

### 4.2 Esquema de datos (resumen)
- **`platform`:**
  - `workspace` (id uuid, product, created_at, expires_at, seed_version);
  - `session` (hash del token, workspace_id, user_id, role, expires_at, created_at);
  - `rate_limit` (hash de IP, ventana, contador);
  - `audit_log` (workspace_id, actor, acción, objetivo, detalle, correlation_id, at).
- **`atlas`:** user, role_permission, customer, interaction, segment, category, form_definition, case, case_activity, comment, attachment (bytea, ≤ 1 MB), notification y notification_pref. Todo lleva `workspace_id`.
- **`pulse`:** system, integration, dependency, transaction, transaction_step, event, dlq_entry, simulator_state y operation_log. Todo lleva `workspace_id`.
- **Migraciones SQL numeradas, fuera del build** (ver §12, corrección 4).

## 5. Aislamiento multiusuario (en el backend)

| Requisito | Implementación |
|---|---|
| Identificador seguro | Token aleatorio de 256 bits en cookie `HttpOnly; Secure; SameSite=Lax; Path=/api`. En la base sólo se guarda su SHA-256, así que una fuga de la base no permite suplantar sesiones. |
| Espacio propio | `POST /api/<producto>/session {role}` crea un workspace y copia el seed con `INSERT … SELECT` desde tablas plantilla, en una transacción. Cambiar de rol dentro del mismo workspace crea otra sesión sobre los mismos datos, para probar el flujo entre roles. |
| Restricción de acceso | El `workspace_id` sale siempre de la sesión, nunca del cliente. Como defensa en profundidad, **Row Level Security** de PostgreSQL: cada transacción fija `SET LOCAL app.workspace_id` y las políticas filtran por él. Un fallo en una consulta tampoco expone datos de otro espacio. |
| Roles y permisos | Matriz por workspace, comprobada en cada ruta del servidor. La interfaz oculta lo que el servidor rechazaría y las pruebas de API lo verifican por rol. |
| Expiración | `expires_at = created_at + 24 h`. Las sesiones caducadas se rechazan con 401. |
| Limpieza controlada | Al crear un workspace se borran por lotes los caducados (`ON DELETE CASCADE`), y el cron diario hace de respaldo. Ambas limpiezas quedan registradas. |
| Abuso y capacidad | 10 espacios por IP y hora, 150 activos en total (503 con Retry-After), cuota de 4 MB por espacio medida por consumo real y límites de peticiones (§12, correcciones 5 y 7). La semilla ocupa 446 KB por espacio. |
| Restablecer | `POST /api/<producto>/workspace/reset` (administrador) borra y vuelve a copiar el seed sólo de su workspace. |

## 6. Contratos desacoplados (migración futura a Spring Boot)

- La SPA sólo conoce HTTP: tipos generados desde `packages/*-contract` y un cliente `fetch` propio. No importa código del servidor.
- Las convenciones se escogen porque Spring las ofrece de forma nativa:
  - **REST** por recurso;
  - errores **RFC 9457 ProblemDetail** (Spring 6 los trae);
  - paginación por **cursor**;
  - concurrencia con **ETag/If-Match** (409/412);
  - validación de campo a campo en `errors[]`;
  - cabecera `X-Correlation-Id`;
  - sesión por cookie opaca.
- El OpenAPI 3.1 se genera de los esquemas Zod y se versiona en el repositorio. Las pruebas de contrato HTTP se ejecutan contra la URL base, así que valdrían igual contra un backend Java.

## 7. ATLAS (Vite, React 19)

- React 19, TypeScript estricto, React Router (data router con carga diferida por ruta), TanStack Query, **React Hook Form + Zod**, TanStack Virtual y Context sólo para sesión, tema y preferencias.
- **Sin Server Components:** es la contrapartida de no migrar. Se compensa con:
  - code splitting por ruta;
  - Suspense con esqueletos;
  - prefetch al pasar el cursor;
  - datos iniciales de la sesión en una sola petición.
- **Primera entrega:**
  - inicio de sesión de demostración (Administrador, Operador o Consulta);
  - listado de expedientes;
  - creación con formulario dinámico multipaso, autoguardado y recuperación del borrador;
  - asignación, transiciones con reglas, historial y auditoría.
- **Reglas de negocio:**
  - Consulta no modifica nada;
  - Operador crea, toma y gestiona expedientes, y aprueba hasta 5 000 000 si **no es su propio expediente** (segregación de funciones);
  - Administrador lo puede todo, incluida la administración.
- Se reutiliza el dominio ya escrito: workflow, permisos, motor de formularios y semilla. Ya está trasladado a `apps/React/src/domain` (y la semilla a `apps/React/server/seed`); `apps/nexus` se eliminó. Lo usan tanto el servidor como la interfaz.
- **Motion:** sólo si una transición no se resuelve bien con CSS. Si se añade, se justifica en un ADR.

## 8. COREPULSE (Angular 22, estático)

- Standalone, Signals y `computed`, RxJS, DI con servicios por dominio, rutas lazy, guards por rol, resolvers en el detalle, formularios reactivos e interceptores (correlación, errores ProblemDetail y sesión caducada).
- **Tiempo real sin procesos en segundo plano:** `timer(0, 3000)` + `switchMap(since)`, que se pausa con la pestaña oculta.
- **Motor perezoso en el servidor:** en cada consulta materializa, de forma determinista (semilla del workspace + minuto), lo ocurrido desde `last_tick` y lo persiste. Los intervalos largos sin visitas se resumen en métricas agregadas en lugar de miles de filas.
- **Escenarios** normal, degradado, caída y ráfaga: producen fallos, reintentos y DLQ reproducibles. Reintentar, reprocesar o pausar son escrituras reales y quedan auditadas.
- Todo lo simulado lleva `simulated: true` y la interfaz lo rotula.

## 9. Cambios en los otros proyectos

- **core:** tarjetas de producto que abren ATLAS y COREPULSE en su URL. Vue y Svelte pasan a «Experimentos» y siguen incrustados.
- **Vue y Svelte:** sin cambios.
- React (ATLAS) ya tiene CSP completa (`default-src 'self'`, sin scripts en línea), `Referrer-Policy` y `Permissions-Policy`. `frame-ancestors` sigue limitado al dominio del portafolio hasta que la entrega 4 decida si ATLAS se abre en su URL o incrustado.

## 10. Lo que necesito de ti para la entrega 1

1. **Crear la base de datos Neon** desde el Marketplace de Vercel (Storage → Neon) y conectarla a los proyectos React y Angular. Vercel inyecta `DATABASE_URL`. Hasta entonces desarrollo y pruebo contra el PostgreSQL 18 local.
2. Confirmar en el panel de Vercel cuál es el sexto proyecto.

## 11. Cronograma

| Entrega | Contenido | Aceptación |
|---|---|---|
| 1 | Plataforma (workspaces, sesiones, RLS, límites, auditoría) + ATLAS: sesión → formulario dinámico → persistencia → asignación → estado → historial y auditoría | Pruebas de API por rol contra PostgreSQL. E2E con los tres roles. Aislamiento verificado: una sesión no ve datos de otra. Persiste tras recargar. Preview en Vercel con Neon. |
| 2 | ATLAS completo: CRM, dashboard con comparación de periodos, notificaciones, administración, adjuntos, modo oscuro y animaciones funcionales | axe 0, 320–1920 px sin overflow, vitals medidos |
| 3 | COREPULSE: API, motor perezoso, dashboard, explorador, eventos/DLQ, integraciones, orquestación, mapa de dependencias | E2E: una caída genera DLQ, el reprocesado la resuelve y todo persiste |
| 4 | Portafolio: tarjetas con capturas reales, Experimentos, textos | Las comprobaciones del portafolio siguen pasando |
| 5 | Validación final: seguridad, rendimiento (incluido el arranque de Neon), accesibilidad y documentación | Informe con mediciones reales |

## 12. Correcciones obligatorias (validación del 2026-12-17)

| # | Corrección | Implementación | Evidencia |
|---|---|---|---|
| 1 | Número real de funciones | React: 2 (`api/index.ts`, `api/cron.ts`). Angular: 1. Resto: 0. Ver §4.1. | `apps/React/api/` contiene exactamente esos dos archivos. |
| 2 | Roles simulados | Administrador, Operador y Consulta son **actores simulados de la demostración, no autenticación real**: elegir una persona no verifica identidad. Lo que sí es real es el aislamiento: cada visitante obtiene un espacio propio con un token opaco. La pantalla de entrada lo dice expresamente. | E2E: «la entrada aclara que los roles son actores simulados». |
| 3 | RLS reforzada | Las funciones se conectan con un rol de aplicación (`atlas_app`) que hereda de `atlas_runtime`: **sin propiedad de tablas, sin BYPASSRLS, sin superusuario**. RLS `ENABLE` + `FORCE` en todas las tablas de producto, con políticas separadas para SELECT, INSERT, UPDATE y DELETE sobre `app.workspace_id` (fijado con `set_config(..., true)`, local a la transacción). Las tablas de `platform` no tienen permisos para el rol de aplicación: sólo funciones `SECURITY DEFINER` con `search_path` fijo. La aplicación comprueba su rol al conectar y se niega a operar si podría saltarse RLS. | Pruebas: rol sin privilegios; sin espacio no ve filas; con un espacio no lee, actualiza, borra ni inserta en otro; la plantilla sólo se lee durante la copia; `platform.*` da *permission denied*; con el rol propietario la API se niega. |
| 4 | Migraciones separadas del build | `pnpm --filter @portfolio/react db:migrate`, **nunca en el build** de previews ni de producción (los previews comparten base). Bloqueo consultivo `pg_try_advisory_lock`: una segunda ejecución simultánea falla de inmediato en vez de esperar. Cada archivo en su transacción, con suma de control registrada (un archivo aplicado no se puede editar). Regla: migraciones compatibles hacia atrás (expandir y luego contraer), porque producción y los previews conviven con el mismo esquema. | Pruebas: idempotencia y rechazo con el bloqueo tomado. |
| 5 | Almacenamiento por consumo real | Disparadores por sentencia (tablas de transición) suman `pg_column_size` de cada fila escrita y restan la borrada en `platform.workspace_usage`; si un espacio supera su cuota (4 MB, unas 9 veces la semilla de 446 KB), la sentencia se aborta y la API responde 507. Además, el alta de espacios se rechaza si la base supera 800 MB (`pg_database_size`) o hay 150 activos: 150 × 4 MB = 600 MB, por debajo del GB gratuito. JSON de datos limitado a 32 KB por expediente. | Pruebas: el consumo crece con cada escritura (+3 filas al crear un expediente) y una escritura que supera la cuota devuelve 507. |
| 6 | Idempotencia de eventos de COREPULSE | Diseño para la entrega 3: cada evento simulado tiene una clave natural determinista (`workspace_id`, flujo, minuto, secuencia) con `UNIQUE` e `INSERT … ON CONFLICT DO NOTHING`; el avance del reloj (`last_tick`) se reclama con `UPDATE … WHERE last_tick = $previo RETURNING` (o `SELECT … FOR UPDATE SKIP LOCKED`), de modo que dos peticiones simultáneas no materializan dos veces el mismo intervalo. Las acciones del operador (reintentar, reprocesar) aceptan `Idempotency-Key`. | Se probará con peticiones concurrentes en la entrega 3. |
| 7 | Rate limiting atómico, proxies y hashes | Una sola sentencia `INSERT … ON CONFLICT DO UPDATE … RETURNING` por petición (ventana fija). **Proxies:** en Vercel se usa `x-real-ip`/`x-forwarded-for`, que el borde de Vercel fija y el cliente no puede falsificar; fuera de Vercel no se confía en ninguna cabecera. **Hashes:** las claves son HMAC-SHA-256 con `RATE_LIMIT_SECRET` (no un hash simple, que con el espacio de IPv4 se invierte por fuerza bruta); los tokens de sesión, SHA-256 de 256 bits aleatorios. Ventanas antiguas purgadas a las 2 h. Límites: 300 peticiones/min por IP, 60 escrituras/min por sesión, 40 inicios de sesión/10 min y 10 espacios/h por IP. | Pruebas: 30 peticiones simultáneas con límite 7 → exactamente 7; el 11.º espacio por IP recibe 429 con Retry-After; la clave guardada es un HMAC de 32 bytes. |
| 8 | Pruebas en el primer preview | Antes de producción, contra la URL del preview: (a) routing por rewrite (`/api/atlas/personas`, `/api/atlas/cases/EXP-00001/transitions` con GET → 405 con Allow) y conservación de la query (`?view=open`); (b) cookie con sus atributos y ausencia de lectura desde JS; (c) métodos: OPTIONS 204 con Allow, HEAD, 405, 415 y 403 por Origin ajeno; (d) SPA fallback en rutas profundas sin capturar `/api`; (e) cron protegido (401 sin `CRON_SECRET`); (f) primera petición tras la suspensión de Neon (latencia medida). Se reutiliza `e2e/src/atlas.mjs` con `ATLAS_URL` apuntando al preview. | Pendiente del preview: lo bloquea la configuración de Neon. En local ya pasan las 37 pruebas de API y las 40 comprobaciones del E2E. |

### Pruebas en local (2026-12-17)

- `pnpm --filter @portfolio/react test` con `ATLAS_TEST_OWNER_URL` y `ATLAS_TEST_APP_URL` (base `*_test`, se recrea): **37/37**.
- `node e2e/src/atlas.mjs` contra `vite dev`: **40/40**: tres roles, formulario dinámico con campos condicionales y validación asíncrona, autoguardado y recuperación, persistencia tras recargar, asignación, petición de información, aprobación y cierre, historial ordenado, aislamiento entre visitantes, axe sin violaciones (entrada, bandeja, formulario, detalle, auditoría, móvil oscuro), 375 px sin desbordes y consola limpia.