import type { EvidenceLevel } from "./types";

/**
 * Mapa de arquitectura Full Stack empresarial.
 *
 * Integridad: cada nodo declara su respaldo. `reference` marca piezas de una arquitectura
 * de referencia que el mapa necesita para ser completo (SSO, gateway, DLQ, trazas…) pero
 * que NO constan en el CV: se muestran atenuadas y rotuladas, nunca como experiencia.
 * Los escenarios usan datos ficticios y no reproducen sistemas de ningún cliente.
 */
export type MapEvidence = EvidenceLevel | "reference";

export const MAP_EVIDENCE_LABEL: Record<MapEvidence, string> = {
  professional: "Experiencia profesional",
  complementary: "Experiencia complementaria",
  skill: "Competencia declarada",
  demo: "Implementado en este portafolio",
  reference: "Arquitectura de referencia (no acreditada)",
};

export type MapDomainId = "identity" | "apps" | "platform" | "api" | "services" | "integration" | "data" | "quality" | "delivery" | "observability";

/** `flow`: columna del recorrido principal (izquierda → derecha). `lane`: banda transversal. */
export type MapDomain = { id: MapDomainId; label: string; placement: "flow" | "lane" };

export const MAP_DOMAINS: MapDomain[] = [
  { id: "identity", label: "Identidad y acceso", placement: "flow" },
  { id: "apps", label: "Aplicaciones frontend", placement: "flow" },
  { id: "platform", label: "Plataforma frontend", placement: "flow" },
  { id: "api", label: "API y seguridad", placement: "flow" },
  { id: "services", label: "Servicios backend", placement: "flow" },
  { id: "integration", label: "Integración y mensajería", placement: "flow" },
  { id: "data", label: "Datos y persistencia", placement: "flow" },
  { id: "quality", label: "Calidad", placement: "lane" },
  { id: "delivery", label: "Entrega", placement: "lane" },
  { id: "observability", label: "Observabilidad", placement: "lane" },
];

export type MapNode = {
  id: string;
  label: string;
  domain: MapDomainId;
  /** Tecnologías concretas (nombres tal como figuran en el CV cuando el nodo es profesional). */
  tech: string[];
  evidence: MapEvidence;
  responsibility: string;
  receives: string;
  produces: string;
  testing: string;
  risks: string;
  /** De dónde sale la evidencia, o por qué no la hay. */
  basis: string;
  /** Proyecto del portafolio que lo desarrolla, si existe. */
  projectId?: string;
};

export const MAP_NODES: MapNode[] = [
  // ── Identidad y acceso ──
  {
    id: "idp",
    label: "Proveedor de identidad",
    domain: "identity",
    tech: ["SSO", "OIDC / OAuth 2.0"],
    evidence: "reference",
    responsibility: "Autenticación centralizada: un único inicio de sesión para varias aplicaciones frontend.",
    receives: "Credenciales del usuario (nunca pasan por las aplicaciones ni por postMessage).",
    produces: "Identidad verificada y tokens de corta duración para el backend (BFF) que gestiona la sesión.",
    testing: "Flujos de login, renovación y revocación; acceso denegado con token expirado.",
    risks: "Compartir tokens entre frontends o guardarlos en almacenamiento accesible desde JavaScript.",
    basis: "No consta en el CV. Pieza de referencia: sin ella el recorrido no empieza.",
  },
  {
    id: "session",
    label: "Sesión y expiración",
    domain: "identity",
    tech: ["Cookies HttpOnly · Secure · SameSite"],
    evidence: "reference",
    responsibility: "Mantener la sesión en el servidor; el frontend avisa de la inactividad, pero no decide si la sesión es válida.",
    receives: "Identidad del proveedor; actividad del usuario.",
    produces: "Sesión validada en cada petición; cierre global.",
    testing: "Expiración por inactividad, cierre global y reintento tras revocar.",
    risks: "Tratar la expiración como un temporizador del cliente.",
    basis: "No consta en el CV. Arquitectura de referencia.",
  },
  {
    id: "permissions",
    label: "Usuarios y permisos",
    domain: "identity",
    tech: ["React", "Next.js", "TypeScript"],
    evidence: "professional",
    responsibility: "Módulos de usuarios, permisos y trazabilidad: qué ve y qué puede hacer cada perfil.",
    receives: "Perfil y roles del usuario autenticado.",
    produces: "Navegación y acciones condicionadas por permiso; registro de trazabilidad.",
    testing: "Matriz rol × acción; la interfaz oculta y el backend rechaza.",
    risks: "Autorizar sólo en la interfaz: el servidor debe volver a comprobarlo.",
    basis: "CV: «Implementación de módulos de usuarios, permisos, trazabilidad y gestión de información» (Nelumbo, proyectos adicionales).",
    projectId: "plataformas-sectoriales",
  },

  // ── Aplicaciones frontend ──
  {
    id: "react-apps",
    label: "Apps React · Next.js",
    domain: "apps",
    tech: ["React", "Next.js", "TypeScript", "MUI"],
    evidence: "professional",
    responsibility: "Aplicaciones corporativas con arquitectura modular, componentes reutilizables y Atomic Design.",
    receives: "Contenido, esquemas de formulario y datos a través de los SDKs.",
    produces: "La interfaz que usa la persona; peticiones de negocio.",
    testing: "Componentes, accesibilidad y E2E de los flujos críticos.",
    risks: "Duplicar en cada app lo que debería vivir en una librería compartida.",
    basis: "CV: experiencia principal en Nelumbo Consultores (SURA México y proyectos adicionales).",
    projectId: "plataformas-sectoriales",
  },
  {
    id: "angular-apps",
    label: "Apps Angular",
    domain: "apps",
    tech: ["Angular", "TypeScript"],
    evidence: "professional",
    responsibility: "Aplicaciones con servicios, observables, rutas y formularios.",
    receives: "Respuestas de APIs REST (Node.js / Express).",
    produces: "Interfaz y peticiones; manejo de asincronía con RxJS.",
    testing: "Servicios y componentes; navegación y redirecciones.",
    risks: "Suscripciones sin cancelar y cargas asíncronas que compiten.",
    basis: "CV: Fundación Progresar (Ago 2023 — Jun 2024).",
    projectId: "progresar",
  },
  {
    id: "mfe",
    label: "Microfrontends",
    domain: "apps",
    tech: ["Angular", "Microfrontends"],
    evidence: "complementary",
    responsibility: "Módulos frontend independientes integrados en una arquitectura distribuida.",
    receives: "Contrato de integración con el host.",
    produces: "Módulos desplegables por separado.",
    testing: "Contratos entre host y módulos; aislamiento de fallos.",
    risks: "Acoplar módulos a través del estado global o del CSS.",
    basis: "CV: experiencia complementaria Angular / Microfrontends (periodo no especificado). Este portafolio lo demuestra con cuatro frameworks.",
    projectId: "portfolio-ecosystem",
  },

  // ── Plataforma frontend ──
  {
    id: "sdk",
    label: "SDKs y librerías internas",
    domain: "platform",
    tech: ["React", "TypeScript"],
    evidence: "professional",
    responsibility: "Estandarizar componentes, funcionalidades y procesos entre múltiples aplicaciones.",
    receives: "Necesidades comunes de varias apps.",
    produces: "Abstracciones versionadas que las apps consumen en lugar de reimplementar.",
    testing: "Pruebas de la librería y de su consumo desde más de una app.",
    risks: "Cambios incompatibles sin versionado; una librería que crece sin límites de responsabilidad.",
    basis: "CV: diseño, implementación, documentación y mantenimiento de SDKs y librerías internas (SURA México).",
    projectId: "sdk-sura",
  },
  {
    id: "formio",
    label: "Form.io",
    domain: "platform",
    tech: ["Form.io"],
    evidence: "professional",
    responsibility: "Formularios dinámicos por esquema: render, validación y envío integrados con servicios.",
    receives: "Esquema del formulario.",
    produces: "Datos validados que viajan por el SDK hasta la API.",
    testing: "Validaciones por esquema y envío con datos inválidos.",
    risks: "Confiar sólo en la validación del cliente.",
    basis: "CV: soluciones basadas en Form.io integradas con flujos de negocio corporativos.",
    projectId: "formio-prismic",
  },
  {
    id: "prismic",
    label: "Prismic",
    domain: "platform",
    tech: ["Prismic"],
    evidence: "professional",
    responsibility: "Contenido administrable: modelos y slices transformados en componentes React.",
    receives: "Consultas de contenido.",
    produces: "Contenido tipado listo para renderizar.",
    testing: "Contenido ausente o incompleto; previsualización.",
    risks: "Acoplar el modelo de contenido a la maquetación.",
    basis: "CV: soluciones basadas en Prismic (SURA México).",
    projectId: "formio-prismic",
  },

  // ── API y seguridad ──
  {
    id: "rest",
    label: "APIs REST",
    domain: "api",
    tech: ["REST"],
    evidence: "professional",
    responsibility: "Contrato HTTP entre interfaces y servicios.",
    receives: "Peticiones de las apps y los SDKs.",
    produces: "Respuestas con códigos de estado y errores consistentes.",
    testing: "Contrato, 400/401/403/404/409/500 y regresión con colecciones.",
    risks: "Romper el contrato sin versionar.",
    basis: "CV: integración de APIs REST (SURA México, Fundación Progresar).",
    projectId: "integracion-cores",
  },
  {
    id: "gateway",
    label: "Gateway y políticas",
    domain: "api",
    tech: ["Validación", "CORS / CSP", "Rate limiting"],
    evidence: "reference",
    responsibility: "Punto de entrada: validación, cabeceras de seguridad y límites de uso.",
    receives: "Todo el tráfico externo.",
    produces: "Peticiones filtradas y trazables (Correlation ID).",
    testing: "Peticiones malformadas, orígenes no permitidos, exceso de peticiones.",
    risks: "Un único punto de fallo sin alta disponibilidad.",
    basis: "No consta en el CV. En este portafolio sí hay CSP, frame-ancestors y validación de origin en postMessage.",
  },

  // ── Servicios backend ──
  {
    id: "spring",
    label: "Java · Spring Boot",
    domain: "services",
    tech: ["Java", "Spring Boot"],
    evidence: "professional",
    responsibility: "Servicios y lógica de negocio: controlador → servicio → dominio → repositorio.",
    receives: "Peticiones REST autenticadas.",
    produces: "Operaciones transaccionales y eventos de integración.",
    testing: "Unitarias del dominio (JUnit) y de integración del controlador.",
    risks: "Lógica de negocio dispersa entre servicio y base de datos sin criterio.",
    basis: "CV: desarrollo y mantenimiento de servicios con Java Spring Boot (SURA México).",
    projectId: "integracion-cores",
  },
  {
    id: "node",
    label: "Node.js · Express",
    domain: "services",
    tech: ["Node.js", "Express", "TypeScript"],
    evidence: "professional",
    responsibility: "APIs y lógica de negocio: router → middleware → controlador → servicio.",
    receives: "Peticiones de la app Angular.",
    produces: "Respuestas REST y escrituras vía ORM/ODM.",
    testing: "Middleware de validación y servicios.",
    risks: "Errores asíncronos no capturados.",
    basis: "CV: Fundación Progresar, Angular + Node.js/Express.",
    projectId: "progresar",
  },

  // ── Integración y mensajería ──
  {
    id: "servicebus",
    label: "Service Bus",
    domain: "integration",
    tech: ["Service Bus"],
    evidence: "professional",
    responsibility: "Propagar cambios entre sistemas desacoplados de forma asíncrona.",
    receives: "Mensajes publicados por los servicios.",
    produces: "Entregas a los consumidores de cada sistema.",
    testing: "Publicación, consumo, duplicados e idempotencia.",
    risks: "Mensajes duplicados o desordenados; consistencia eventual mal comunicada.",
    basis: "CV: sincronización e integración entre múltiples cores mediante APIs REST, integraciones y Service Bus.",
    projectId: "integracion-cores",
  },
  {
    id: "cores",
    label: "Sincronización entre cores",
    domain: "integration",
    tech: ["REST", "Service Bus"],
    evidence: "professional",
    responsibility: "Mantener la información consistente entre varios sistemas centrales.",
    receives: "Eventos y llamadas de integración.",
    produces: "Actualización en los sistemas destino; continuidad de procesos.",
    testing: "Escenarios de fallo parcial y reprocesamiento.",
    risks: "Divergencia silenciosa entre sistemas.",
    basis: "CV: mantenimiento de la sincronización entre múltiples cores (SURA México).",
    projectId: "integracion-cores",
  },
  {
    id: "dlq",
    label: "Reintentos y DLQ",
    domain: "integration",
    tech: ["Retry policy", "Dead-letter queue"],
    evidence: "reference",
    responsibility: "Aislar los mensajes que fallan de forma repetida para inspeccionarlos y reprocesarlos.",
    receives: "Mensajes que superan el número de entregas.",
    produces: "Cola de mensajes fallidos con su motivo.",
    testing: "Consumidor que falla siempre; reprocesamiento tras la corrección.",
    risks: "Una DLQ que nadie vigila.",
    basis: "No consta en el CV. Patrón de referencia para el escenario de fallo.",
  },

  // ── Datos ──
  {
    id: "oracle",
    label: "Oracle · SQL · PL/SQL",
    domain: "data",
    tech: ["Oracle", "SQL", "PL/SQL"],
    evidence: "professional",
    responsibility: "Consultas, lógica cercana a los datos y mantenimiento de información.",
    receives: "Operaciones de los servicios.",
    produces: "Datos consistentes dentro de una transacción.",
    testing: "Procedimientos con datos límite; bloqueos y excepciones.",
    risks: "Lógica en PL/SQL sin pruebas ni versionado.",
    basis: "CV: gestión de consultas, lógica y mantenimiento en Oracle mediante SQL y PL/SQL.",
    projectId: "integracion-cores",
  },
  {
    id: "mongo",
    label: "MongoDB",
    domain: "data",
    tech: ["MongoDB"],
    evidence: "professional",
    responsibility: "Documentos para información con estructura flexible.",
    receives: "Escrituras de los servicios.",
    produces: "Lecturas por documento e índices.",
    testing: "Índices y validación de esquema.",
    risks: "Modelar relaciones fuertes como documentos anidados.",
    basis: "CV: trabajo con MongoDB (SURA México, Fundación Progresar).",
  },
  {
    id: "orm",
    label: "MySQL · Prisma · Mongoose",
    domain: "data",
    tech: ["MySQL", "Prisma", "Mongoose"],
    evidence: "professional",
    responsibility: "Persistencia relacional y documental desde Node.js con modelos tipados.",
    receives: "Operaciones del servicio Express.",
    produces: "Datos persistidos con relaciones y validaciones.",
    testing: "Migraciones y relaciones.",
    risks: "Consultas N+1 ocultas por el ORM.",
    basis: "CV: integración de bases relacionales y no relacionales mediante Prisma y Mongoose (Fundación Progresar).",
    projectId: "progresar",
  },

  // ── Calidad ──
  {
    id: "swagger",
    label: "Swagger / OpenAPI",
    domain: "quality",
    tech: ["Swagger"],
    evidence: "skill",
    responsibility: "Contrato y exploración de la API.",
    receives: "Definición de endpoints.",
    produces: "Documentación navegable y esquemas.",
    testing: "Respuestas conformes al esquema.",
    risks: "Documentación desfasada respecto al código.",
    basis: "CV: competencia declarada en Testing y APIs.",
  },
  {
    id: "postman",
    label: "Postman",
    domain: "quality",
    tech: ["Postman"],
    evidence: "skill",
    responsibility: "Colecciones de integración HTTP por entorno.",
    receives: "Contrato de la API.",
    produces: "Regresión de endpoints y casos de error.",
    testing: "Autenticación, autorización, validación y reglas de negocio.",
    risks: "Colecciones que dependen de datos que cambian.",
    basis: "CV: competencia declarada en Testing y APIs.",
  },
  {
    id: "unit",
    label: "Jest · JUnit",
    domain: "quality",
    tech: ["Jest", "JUnit"],
    evidence: "skill",
    responsibility: "Pruebas automatizadas del comportamiento del código.",
    receives: "Unidades de frontend (Jest) y backend (JUnit).",
    produces: "Regresión rápida en cada cambio.",
    testing: "—",
    risks: "Probar la implementación en lugar del comportamiento.",
    basis: "CV: competencia declarada en Testing y APIs.",
  },
  {
    id: "e2e",
    label: "Vitest · Playwright · axe",
    domain: "quality",
    tech: ["Vitest", "Playwright", "axe-core"],
    evidence: "demo",
    responsibility: "Contratos, integración entre frames, accesibilidad WCAG y overflow responsive.",
    receives: "El ecosistema en ejecución.",
    produces: "Pruebas de contrato, escenarios E2E y auditorías axe en cada paleta y modo.",
    testing: "—",
    risks: "Pruebas E2E lentas que nadie ejecuta.",
    basis: "Implementado en este repositorio (packages/contracts, e2e/).",
    projectId: "portfolio-ecosystem",
  },

  // ── Entrega ──
  {
    id: "git",
    label: "Git · ramas y PRs",
    domain: "delivery",
    tech: ["Git"],
    evidence: "professional",
    responsibility: "Control de versiones, ramas por cambio y revisión antes de integrar.",
    receives: "Cambios de código.",
    produces: "Historial revisado y ramas listas para integrar.",
    testing: "Checks obligatorios antes del merge.",
    risks: "Ramas de larga vida que divergen.",
    basis: "CV: Git en el stack de todas las experiencias de Nelumbo.",
  },
  {
    id: "azdo",
    label: "Azure DevOps",
    domain: "delivery",
    tech: ["Azure DevOps"],
    evidence: "professional",
    responsibility: "Repositorios, trabajo y entrega del proyecto.",
    receives: "Ramas y pull requests.",
    produces: "Builds y artefactos para cada entorno.",
    testing: "Validación del pipeline por rama.",
    risks: "Secretos en variables sin proteger.",
    basis: "CV: Azure DevOps en el stack de SURA México. El detalle de los pipelines no consta.",
  },
  {
    id: "ci",
    label: "CI: lint · build · test",
    domain: "delivery",
    tech: ["GitHub Actions", "Turborepo"],
    evidence: "demo",
    responsibility: "Validar cada cambio del monorepo antes de integrarlo.",
    receives: "Push y pull requests.",
    produces: "Lint, typecheck, build y tests de las cinco apps.",
    testing: "—",
    risks: "Un pipeline lento que invita a saltárselo.",
    basis: "Definido en .github/workflows/ci.yml de este repositorio; pendiente de ejecutar en GitHub (sin remoto propio todavía).",
    projectId: "portfolio-ecosystem",
  },
  {
    id: "releases",
    label: "Coordinación de releases",
    domain: "delivery",
    tech: [],
    evidence: "professional",
    responsibility: "Coordinar la salida a producción con los equipos Backend, QA y DevOps.",
    receives: "Versiones validadas en QA.",
    produces: "Releases coordinados.",
    testing: "Validación funcional en QA antes de producción.",
    risks: "Dependencias entre equipos sin fecha común.",
    basis: "CV: coordinación de releases y trabajo conjunto con Backend, QA y DevOps (SURA México).",
  },

  // ── Observabilidad ──
  {
    id: "heartbeat",
    label: "Health checks · latido",
    domain: "observability",
    tech: ["FRAME_PING / FRAME_PONG"],
    evidence: "demo",
    responsibility: "Detectar que un componente dejó de responder y mostrarlo sin tumbar el resto.",
    receives: "Latido periódico.",
    produces: "Estado conectado / desconectado y reconexión.",
    testing: "Frame que deja de responder (E2E).",
    risks: "Un falso positivo por una pestaña en segundo plano.",
    basis: "Implementado en el host de este portafolio (useFrameBridge).",
    projectId: "portfolio-ecosystem",
  },
  {
    id: "logs",
    label: "Logs · Correlation ID",
    domain: "observability",
    tech: ["Logs estructurados", "Correlation ID"],
    evidence: "reference",
    responsibility: "Seguir una operación a través de servicios y mensajes.",
    receives: "Eventos de cada servicio.",
    produces: "Una traza consultable por operación.",
    testing: "Que el ID se propaga de la petición al mensaje.",
    risks: "Datos personales en los logs.",
    basis: "No consta en el CV. Arquitectura de referencia.",
  },
  {
    id: "tracing",
    label: "Trazas y métricas",
    domain: "observability",
    tech: ["Distributed tracing", "Métricas"],
    evidence: "reference",
    responsibility: "Latencia y errores por servicio; alertas.",
    receives: "Instrumentación de los servicios.",
    produces: "Paneles y alertas.",
    testing: "Alerta disparada por un error inyectado.",
    risks: "Métricas sin dueño ni umbrales.",
    basis: "No consta en el CV. Arquitectura de referencia.",
  },
];

/** `sync`: llamada que espera respuesta. `async`: mensaje. `flow`: secuencia de trabajo (entrega, calidad). */
export type MapEdge = { from: string; to: string; kind: "sync" | "async" | "flow"; label?: string };

export const MAP_EDGES: MapEdge[] = [
  { from: "idp", to: "session", kind: "sync", label: "identidad" },
  { from: "session", to: "react-apps", kind: "sync", label: "sesión" },
  { from: "session", to: "angular-apps", kind: "sync" },
  { from: "permissions", to: "react-apps", kind: "sync", label: "permisos" },
  { from: "mfe", to: "angular-apps", kind: "sync", label: "integra" },
  { from: "react-apps", to: "sdk", kind: "sync" },
  { from: "react-apps", to: "formio", kind: "sync" },
  { from: "react-apps", to: "prismic", kind: "sync" },
  { from: "sdk", to: "rest", kind: "sync", label: "HTTP" },
  { from: "formio", to: "rest", kind: "sync", label: "envío" },
  { from: "angular-apps", to: "rest", kind: "sync" },
  { from: "gateway", to: "rest", kind: "sync", label: "filtra" },
  { from: "rest", to: "spring", kind: "sync" },
  { from: "rest", to: "node", kind: "sync" },
  { from: "spring", to: "servicebus", kind: "async", label: "publica" },
  { from: "spring", to: "oracle", kind: "sync", label: "transacción" },
  { from: "spring", to: "mongo", kind: "sync" },
  { from: "node", to: "orm", kind: "sync" },
  { from: "servicebus", to: "cores", kind: "async", label: "entrega" },
  { from: "servicebus", to: "dlq", kind: "async", label: "agota reintentos" },
  { from: "unit", to: "swagger", kind: "flow" },
  { from: "swagger", to: "postman", kind: "flow" },
  { from: "postman", to: "e2e", kind: "flow" },
  { from: "git", to: "azdo", kind: "flow" },
  { from: "azdo", to: "ci", kind: "flow" },
  { from: "ci", to: "releases", kind: "flow" },
  { from: "heartbeat", to: "logs", kind: "flow" },
  { from: "logs", to: "tracing", kind: "flow" },
];

export type JourneyStep = {
  title: string;
  detail: string;
  nodes: string[];
  /** Pares "from>to" de MAP_EDGES recorridos en este paso. */
  edges: string[];
  /** Ejemplo ilustrativo (datos ficticios). */
  sample?: { label: string; code: string };
};

export type Journey = { id: string; label: string; summary: string; steps: JourneyStep[] };

export const JOURNEYS: Journey[] = [
  {
    id: "operation",
    label: "Operación de negocio",
    summary: "Un usuario actualiza un registro: desde el inicio de sesión hasta la sincronización con otros sistemas.",
    steps: [
      {
        title: "Inicio de sesión centralizado",
        detail: "El proveedor de identidad autentica una vez; la sesión vive en el servidor. Pieza de referencia: no consta en el CV.",
        nodes: ["idp", "session"],
        edges: ["idp>session"],
      },
      {
        title: "La interfaz aplica permisos",
        detail: "La app React / Next.js recibe la sesión y muestra sólo las acciones permitidas para el perfil.",
        nodes: ["session", "permissions", "react-apps"],
        edges: ["session>react-apps", "permissions>react-apps"],
      },
      {
        title: "Formulario y SDK",
        detail: "Form.io valida por esquema; el SDK interno centraliza la llamada y el tratamiento de errores.",
        nodes: ["react-apps", "formio", "sdk"],
        edges: ["react-apps>formio", "react-apps>sdk"],
      },
      {
        title: "Petición REST",
        detail: "El contrato HTTP lleva el Correlation ID que acompañará a la operación hasta el final.",
        nodes: ["sdk", "formio", "rest"],
        edges: ["sdk>rest", "formio>rest"],
        sample: {
          label: "Petición (ficticia)",
          code: 'PUT /api/v1/registros/DEMO-001\nContent-Type: application/json\nX-Correlation-ID: demo-7f3a\n\n{ "estado": "ACTIVO", "version": 4 }',
        },
      },
      {
        title: "Servicio Spring Boot",
        detail: "El backend vuelve a comprobar el permiso, aplica las reglas de negocio y abre la transacción.",
        nodes: ["rest", "spring"],
        edges: ["rest>spring"],
      },
      {
        title: "Persistencia en Oracle",
        detail: "Escritura y lógica PL/SQL dentro de una transacción; si falla, no se publica nada.",
        nodes: ["spring", "oracle"],
        edges: ["spring>oracle"],
      },
      {
        title: "Publicación en Service Bus",
        detail: "Tras confirmar, el servicio publica el cambio. A partir de aquí la consistencia es eventual.",
        nodes: ["spring", "servicebus"],
        edges: ["spring>servicebus"],
        sample: {
          label: "Mensaje (ficticio)",
          code: '{\n  "messageId": "msg-0192",\n  "correlationId": "demo-7f3a",\n  "type": "RegistroActualizado",\n  "entityId": "DEMO-001",\n  "version": 5\n}',
        },
      },
      {
        title: "Sincronización entre cores",
        detail: "Los consumidores actualizan los sistemas destino; la versión permite descartar duplicados.",
        nodes: ["servicebus", "cores"],
        edges: ["servicebus>cores"],
      },
      {
        title: "Respuesta a la interfaz",
        detail: "La API responde sin esperar a la sincronización: la interfaz informa de que el cambio quedó aceptado.",
        nodes: ["rest", "sdk", "react-apps"],
        edges: ["sdk>rest", "react-apps>sdk"],
        sample: {
          label: "Respuesta (ficticia)",
          code: 'HTTP/1.1 202 Accepted\nX-Correlation-ID: demo-7f3a\n\n{ "id": "DEMO-001", "estado": "ACEPTADO", "version": 5 }',
        },
      },
    ],
  },
  {
    id: "failure",
    label: "Fallo de un consumidor",
    summary: "Qué ocurre cuando un sistema destino no puede procesar un mensaje. Escenario de referencia, con datos ficticios.",
    steps: [
      { title: "Se publica el mensaje", detail: "El servicio confirma su transacción y publica el cambio.", nodes: ["spring", "servicebus"], edges: ["spring>servicebus"] },
      { title: "El consumidor falla", detail: "El sistema destino rechaza el mensaje (por ejemplo, porque falta una referencia). El mensaje no se pierde.", nodes: ["servicebus", "cores"], edges: ["servicebus>cores"] },
      { title: "Reintentos", detail: "El bus vuelve a entregar el mensaje; el consumidor es idempotente, así que repetir no duplica efectos.", nodes: ["servicebus", "cores"], edges: ["servicebus>cores"] },
      {
        title: "A la cola de fallidos",
        detail: "Superado el límite de entregas, el mensaje pasa a la DLQ con su motivo. Patrón de referencia: no consta en el CV.",
        nodes: ["servicebus", "dlq"],
        edges: ["servicebus>dlq"],
        sample: { label: "Mensaje en DLQ (ficticio)", code: '{\n  "messageId": "msg-0192",\n  "deliveryCount": 10,\n  "deadLetterReason": "ReferenciaInexistente",\n  "correlationId": "demo-7f3a"\n}' },
      },
      { title: "Diagnóstico", detail: "El Correlation ID une la petición original, el mensaje y el error en los logs.", nodes: ["dlq", "logs"], edges: [] },
      { title: "Corrección y reprocesamiento", detail: "Corregida la causa, el mensaje se reenvía y los sistemas vuelven a ser consistentes.", nodes: ["dlq", "cores"], edges: ["servicebus>cores"] },
    ],
  },
  {
    id: "delivery",
    label: "Del commit a producción",
    summary: "Cómo llega un cambio a producción: ramas, revisión, validación automática y release coordinado.",
    steps: [
      { title: "Rama por cambio", detail: "Cada cambio vive en su rama y entra por pull request con revisión.", nodes: ["git"], edges: [] },
      { title: "Repositorio y trabajo en Azure DevOps", detail: "El PR se integra en el repositorio del proyecto, enlazado con el trabajo planificado.", nodes: ["git", "azdo"], edges: ["git>azdo"] },
      { title: "Validación automática", detail: "Lint, tipos, build y tests. En este portafolio, el pipeline está en .github/workflows/ci.yml.", nodes: ["azdo", "ci", "unit", "e2e"], edges: ["azdo>ci"] },
      { title: "Contrato y regresión de API", detail: "Swagger documenta el contrato y las colecciones de Postman lo ejercitan por entorno.", nodes: ["swagger", "postman"], edges: ["swagger>postman"] },
      { title: "Release coordinado", detail: "Salida a producción acordada con Backend, QA y DevOps.", nodes: ["ci", "releases"], edges: ["ci>releases"] },
    ],
  },
];
