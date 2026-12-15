/**
 * Caso del Cockpit: consola de ingeniería construida por el propietario para su trabajo diario
 * en un proyecto profesional del sector asegurador.
 *
 * Fuente: revisión del repositorio privado de la herramienta (React + Express + MongoDB) y del
 * microservicio con el que trabaja (Spring Boot + Oracle). El código no se publica. Se omiten a
 * propósito: nombres del cliente, de sistemas internos, de microservicios, paquetes y funciones
 * PL/SQL, rutas reales de los endpoints, organizaciones y proyectos de Azure DevOps, identificadores
 * de historias y tareas, URLs de ambientes y cualquier credencial.
 *
 * Los fragmentos de código de esta página son esquemas simplificados escritos para explicar el
 * diseño, no copias del código privado.
 */

export const COCKPIT_CASE_SOURCE = {
  kind: "private-repo" as const,
  note: "Herramienta propia usada en un proyecto profesional. Código privado, revisado para documentar este caso; no se publica.",
};

export type CaseLayerId = "console" | "bff" | "mongo" | "ms" | "oracle" | "azure" | "ai" | "git";

export type CaseLayer = {
  id: CaseLayerId;
  name: string;
  tech: string[];
  role: string;
  responsibilities: string[];
  /** Decisión de diseño observable en el código. */
  decision: string;
};

export const CASE_LAYERS: CaseLayer[] = [
  {
    id: "console",
    name: "Consola web",
    tech: ["React 19", "Vite", "React Router", "TanStack Query", "Zustand", "React Flow + ELK", "Monaco", "Recharts"],
    role: "Puesto de trabajo del desarrollador: probar el microservicio, consultar datos, preparar tareas y seguir el flujo de IA.",
    responsibilities: [
      "Catálogo central de endpoints: cada operación declara método, ruta, si necesita identificador y la función PL/SQL que la respalda",
      "Constructor de peticiones, cuerpos de ejemplo, ejecución masiva desde CSV/Excel e inspector de petición/respuesta",
      "Selector de ambiente LOCAL · DEV · QA sin reiniciar",
      "Grafo de historias y tareas con disposición automática y Prompt Studio",
    ],
    decision: "El navegador nunca habla directamente con el microservicio, con Azure DevOps ni con MongoDB: todo pasa por el BFF.",
  },
  {
    id: "bff",
    name: "BFF (Backend for Frontend)",
    tech: ["Node 20", "Express", "MongoDB driver"],
    role: "Único punto de entrada del navegador: proxy por ambiente, persistencia propia, integración con Azure DevOps y orquestación de IA.",
    responsibilities: [
      "Proxy `/ms-proxy/:ambiente/*`: reenvía método, cuerpo y autorización al ambiente elegido y responde 502 con una pista si el servicio no está levantado",
      "Elimina el problema de CORS y mantiene fuera del navegador el token de Azure DevOps",
      "API de historial, favoritos, pendientes, fichas y métricas del panel",
      "Orquestador del flujo de IA con una máquina de estados persistida",
    ],
    decision: "Un proxy por ambiente en lugar de configurar CORS en cada microservicio: el cambio de ambiente es un parámetro de ruta.",
  },
  {
    id: "mongo",
    name: "MongoDB",
    tech: ["MongoDB", "colecciones por caso de uso"],
    role: "Memoria de la herramienta, no del negocio: no sustituye a la base de datos del microservicio.",
    responsibilities: [
      "Historial de cada petición (ambiente, ruta, estado, duración, cuerpos) para el panel y la auditoría",
      "Caché de historias y tareas de Azure DevOps, notas y disposición del grafo por tarea",
      "Borradores de prompts y ejecuciones del flujo de IA (`prompt_runs`) con su línea de tiempo",
      "Muestras de sólo lectura para generar escenarios de prueba",
    ],
    decision: "Base documental porque los registros son heterogéneos (peticiones, tareas, prompts, ejecuciones) y cambian de forma sin migraciones.",
  },
  {
    id: "ms",
    name: "Microservicio",
    tech: ["Java", "Spring Boot (Web MVC, Validation, Security, Actuator)", "Gradle", "MapStruct", "Lombok"],
    role: "Expone la API REST versionada del dominio y delega la lógica transaccional en Oracle.",
    responsibilities: [
      "Arquitectura limpia en módulos: modelo y casos de uso (dominio), adaptadores de entrada (API REST) y de salida (repositorio), y la aplicación que los ensambla",
      "Un adaptador de salida por agregado del dominio; cada uno invoca funciones PL/SQL",
      "Pruebas unitarias por caso de uso y por adaptador; análisis estático con Sonar",
    ],
    decision: "El dominio no conoce Oracle: los casos de uso dependen de puertos y el adaptador traduce a llamadas PL/SQL.",
  },
  {
    id: "oracle",
    name: "Oracle · PL/SQL",
    tech: ["Oracle Database", "PL/SQL (paquetes y funciones)", "JDBC CallableStatement", "cursores REF"],
    role: "Reglas y persistencia del dominio dentro de paquetes PL/SQL.",
    responsibilities: [
      "Una función por operación de la API (listar, consultar, alta, actualización, rangos…)",
      "Parámetros tipados de entrada y salida, y cursores para devolver colecciones",
      "Códigos de error de negocio (ERR-XX) que los manejadores de excepciones del microservicio traducen a respuestas HTTP",
    ],
    decision: "La consola muestra qué función PL/SQL respalda cada endpoint: probar la API es también probar el paquete.",
  },
  {
    id: "azure",
    name: "Azure DevOps",
    tech: ["REST API", "WIQL"],
    role: "Fuente de las historias y tareas, en sólo lectura.",
    responsibilities: ["Lectura de jerarquía historia → tareas, criterios de aceptación y estado", "Sincronización a la caché de MongoDB"],
    decision: "Sólo lectura: la herramienta prepara el trabajo, pero no cambia el estado de las tareas por su cuenta.",
  },
  {
    id: "ai",
    name: "Asistentes de IA",
    tech: ["ChatGPT", "Claude", "Gemini", "Cursor", "API de OpenAI (opcional)"],
    role: "Redactar planes, casos de prueba, contratos y revisiones a partir del contexto real de la tarea.",
    responsibilities: [
      "Plantillas por tipo de trabajo: backend, frontend, PL/SQL, casos de prueba, alcance, riesgos, Swagger, revisión tipo Sonar, code review, README",
      "El prompt se compone con los datos de la tarea; lo que no consta se marca como `unknown`, no se inventa",
      "El modelo se usa copiando el prompt o, si hay clave configurada, por API desde el servidor",
    ],
    decision: "La IA propone; el orquestador valida y las herramientas ejecutan. Una persona revisa siempre el resultado.",
  },
  {
    id: "git",
    name: "Git y artefactos",
    tech: ["Git", "Markdown / JSON", "Postman · Newman", "Maven / npm"],
    role: "Dejar cada tarea preparada en el repositorio correcto, con su documentación y sus pruebas.",
    responsibilities: [
      "Rama aislada por tarea creada desde la rama base de QA",
      "Artefactos por tarea: especificación, plan, contexto para el agente, escenarios y colección de Postman, resultado de ejecución",
      "Build y pruebas con comandos permitidos según el perfil (Java, React o PL/SQL)",
    ],
    decision: "Nunca hace push ni merge: la integración sigue pasando por la revisión del equipo.",
  },
];

export const CASE_EDGES: { from: CaseLayerId; to: CaseLayerId; label: string }[] = [
  { from: "console", to: "bff", label: "HTTP mismo origen (proxy de Vite)" },
  { from: "bff", to: "ms", label: "proxy por ambiente · Basic Auth reenviada" },
  { from: "ms", to: "oracle", label: "CallableStatement → función PL/SQL" },
  { from: "bff", to: "mongo", label: "historial, caché, prompts, ejecuciones" },
  { from: "bff", to: "azure", label: "REST sólo lectura · token sólo en servidor" },
  { from: "bff", to: "ai", label: "prompt compuesto · API opcional" },
  { from: "bff", to: "git", label: "rama aislada · build · tests · Postman" },
];

/** Recorrido de una petición de prueba desde la consola hasta Oracle. */
export const REQUEST_TRACE: { layer: CaseLayerId; step: string }[] = [
  { layer: "console", step: "El desarrollador elige una operación del catálogo y el ambiente (por ejemplo QA). El cuerpo se edita sobre una plantilla de ejemplo para esa operación." },
  { layer: "console", step: "El cliente HTTP añade la cabecera de autorización y llama a `/ms-proxy/QA/v1/{recurso}` en el mismo origen." },
  { layer: "bff", step: "El BFF resuelve la URL base de QA, reenvía método, cuerpo y autorización, y espera la respuesta." },
  { layer: "ms", step: "El controlador valida la petición y llama al caso de uso; éste usa el puerto del repositorio." },
  { layer: "oracle", step: "El adaptador prepara la llamada a la función PL/SQL con parámetros tipados y lee el resultado o el cursor." },
  { layer: "ms", step: "El resultado se mapea al modelo de dominio y a la respuesta; los códigos de error de negocio se traducen a HTTP." },
  { layer: "console", step: "La consola muestra estado y duración y guarda la petición en el historial (MongoDB) para el panel." },
];

export type AiStateId =
  | "PENDING"
  | "CONTEXT_READY"
  | "PLANNING"
  | "PLAN_READY"
  | "IMPLEMENTING"
  | "BUILDING"
  | "TESTING"
  | "QA_PREPARING"
  | "QA_EXECUTING"
  | "REVIEWING"
  | "READY_FOR_REVIEW";

/** Máquina de estados del flujo «Pro» (persistida; permite reanudar desde el último estado). */
export const AI_STATES: { id: AiStateId; label: string; who: "herramienta" | "IA" | "persona + IA" | "persona"; does: string; artifact: string | null }[] = [
  { id: "PENDING", label: "Pendiente", who: "persona", does: "Elige la tarea, el perfil (Java, React o PL/SQL) y activa el modo explícitamente.", artifact: null },
  { id: "CONTEXT_READY", label: "Contexto", who: "herramienta", does: "Construye la especificación desde Azure DevOps: tarea, historia padre, criterios, endpoints citados y repositorio. Lo que no consta queda como «unknown».", artifact: "task.json" },
  { id: "PLANNING", label: "Planificación", who: "IA", does: "Prompt de planificación con la plantilla del perfil; el modelo devuelve un plan técnico.", artifact: "planning/prompt.md · response.md" },
  { id: "PLAN_READY", label: "Plan", who: "herramienta", does: "Convierte el plan en un plan de ejecución estructurado.", artifact: "plan-tecnico.md · execution-plan.json" },
  { id: "IMPLEMENTING", label: "Implementación", who: "persona + IA", does: "Prepara la rama aislada y el contexto para el agente del editor; el código lo escribe y revisa el desarrollador con el asistente.", artifact: "agent-context.json" },
  { id: "BUILDING", label: "Build", who: "herramienta", does: "Ejecuta el build del perfil (por ejemplo, compilación Maven) con lista blanca de comandos y límite de tiempo.", artifact: null },
  { id: "TESTING", label: "Pruebas", who: "herramienta", does: "Ejecuta las pruebas del perfil y guarda salida y código de retorno.", artifact: null },
  { id: "QA_PREPARING", label: "QA", who: "herramienta", does: "Genera escenarios positivos y negativos y una colección de Postman; usa muestras de MongoDB en sólo lectura.", artifact: "qa/scenarios.json · collection.json" },
  { id: "QA_EXECUTING", label: "Ejecución QA", who: "herramienta", does: "Ejecuta la colección con Newman si está disponible; si no, la deja preparada y lo registra.", artifact: "qa/execution.json" },
  { id: "REVIEWING", label: "Quality gate", who: "herramienta", does: "Evalúa build, pruebas, criterios de aceptación y escenarios. Nunca marca la tarea como completada si falla un criterio crítico.", artifact: "metadata.json" },
  { id: "READY_FOR_REVIEW", label: "Revisión", who: "persona", does: "El desarrollador revisa el diff, los artefactos y el informe; decide y abre la integración por el canal habitual del equipo.", artifact: null },
];

/** Controles que impiden que la automatización actúe fuera de su perímetro. */
export const AI_GUARDRAILS: { rule: string; how: string }[] = [
  { rule: "Herramientas por perfil", how: "Cada perfil declara qué herramientas puede usar (sistema de archivos, git, lectura de MongoDB, Postman, shell). Pedir otra devuelve 403." },
  { rule: "Comandos en lista blanca", how: "Sólo binarios declarados en el perfil (por ejemplo mvn, npm, git, newman), con 5 minutos de límite y salida truncada." },
  { rule: "Sin push ni merge", how: "La rama `feature/TK-{id}` se crea localmente desde la base de QA; publicar sigue siendo una decisión humana." },
  { rule: "Datos en sólo lectura", how: "La herramienta de MongoDB sólo hace `find` con un máximo de 50 documentos; escribir está deshabilitado en todos los perfiles." },
  { rule: "Secretos en el servidor", how: "El token de Azure DevOps y la clave de la API del modelo viven en variables del servidor; el navegador nunca los recibe." },
  { rule: "Sin datos inventados", how: "La especificación marca como «unknown» lo que la tarea no dice, y el quality gate exige criterios de aceptación reales." },
  { rule: "Modo explícito", how: "El flujo nuevo es opcional (casilla + perfil); el flujo anterior queda intacto como predeterminado." },
];

/** Limitaciones conocidas, observadas en el propio código. */
export const CASE_LIMITATIONS: string[] = [
  "Es una herramienta local de desarrollador: la API genérica de colecciones del BFF no tiene autenticación y no debe exponerse.",
  "El perfil PL/SQL no compila ni ejecuta pruebas: la validación de paquetes se hace contra la base de datos del ambiente.",
  "Newman es opcional; sin él, la colección queda preparada pero no ejecutada, y el quality gate lo refleja como «no ejecutado».",
  "La implementación la sigue haciendo una persona con el asistente; la herramienta prepara contexto y verifica, no programa sola.",
  "Azure DevOps se lee, no se escribe: los comentarios sugeridos se copian a mano.",
];

/** Lo que el caso no muestra, y por qué. */
export const CASE_OMISSIONS =
  "No se muestran el cliente, los nombres de sistemas y microservicios, los paquetes y funciones PL/SQL, las rutas reales, los datos ni el código fuente: pertenecen a un proyecto privado.";

/* ------------------------------------------------------------------------- */
/* Quality gate: reimplementación de las reglas para la demostración.         */
/* ------------------------------------------------------------------------- */

/** `null` = no se ejecutó (perfil sin build, Newman no disponible…). */
export type GateInput = {
  build: boolean | null;
  tests: boolean | null;
  acceptanceCriteria: boolean;
  positiveScenarios: boolean;
  negativeScenarios: boolean;
  postmanExecuted: boolean | null;
};

export type GateResult = { passed: boolean; readyForReview: boolean; failedCritical: string[]; notRun: string[]; summary: string };

/**
 * Mismas reglas que el quality gate de la herramienta, reescritas en TypeScript:
 * - Críticos: criterios de aceptación reales, al menos un escenario positivo y build que no haya fallado.
 * - Todo en verde: lo anterior más pruebas superadas o no aplicables.
 * - Lo no ejecutado (`null`) no cuenta como superado: se informa aparte.
 * Los escenarios negativos y la ejecución de Postman se informan, pero no bloquean.
 */
export function evaluateGate(i: GateInput): GateResult {
  const failedCritical = [
    !i.acceptanceCriteria && "criterios de aceptación",
    !i.positiveScenarios && "escenario positivo",
    i.build === false && "build",
  ].filter((x): x is string => Boolean(x));
  const notRun = [i.build === null && "build", i.tests === null && "pruebas", i.postmanExecuted === null && "colección Postman"].filter((x): x is string => Boolean(x));
  const readyForReview = failedCritical.length === 0;
  const passed = readyForReview && i.tests !== false;
  return {
    passed,
    readyForReview,
    failedCritical,
    notRun,
    summary: passed ? "Todos los criterios evaluables pasaron" : readyForReview ? "Lista para revisión, con criterios por atender" : "Bloqueada: falla un criterio crítico",
  };
}
