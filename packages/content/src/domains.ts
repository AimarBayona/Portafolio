import type { CodeSnippet, DataEntity, DataRelation, DataTechnology, FrontendPractice, RequestFlow, TradeOff } from "./types";

/* ========================================================================= */
/* Backend Engineering                                                        */
/* ========================================================================= */

/**
 * Recorridos de una petición, de la interfaz a la persistencia. Las capas y tecnologías
 * proceden del CV; el encadenamiento es conceptual (no representa la topología real).
 */
export const requestFlows: RequestFlow[] = [
  {
    id: "corporativo",
    label: "Corporativo · sector asegurador",
    context: "Soluciones para SURA México a través de Nelumbo Consultores (Nov 2024 — actualidad).",
    evidence: "professional",
    sources: ["cv", "carta"],
    steps: [
      {
        id: "ui",
        layer: "Interfaz",
        title: "React · Next.js",
        responsibility: "Captura la operación con componentes reutilizables (Atomic Design), formularios gestionados con Form.io y contenido administrable con Prismic.",
        tech: ["React", "Next.js", "TypeScript", "Form.io", "Prismic"],
        contract: "Interacción del usuario → petición HTTP tipada",
        evidence: "professional",
      },
      {
        id: "shared",
        layer: "Capa compartida",
        title: "SDKs y librerías internas",
        responsibility: "Estandariza componentes, funcionalidades y procesos para que varias aplicaciones resuelvan lo mismo de la misma forma.",
        tech: ["TypeScript", "SDKs internos"],
        contract: "API pública de la librería, versionada",
        evidence: "professional",
      },
      {
        id: "api",
        layer: "Servicios",
        title: "API REST · Spring Boot",
        responsibility: "Expone los servicios y ejecuta la lógica de negocio; valida y traduce entre el contrato HTTP y el modelo interno.",
        tech: ["Java", "Spring Boot", "REST"],
        contract: "JSON sobre HTTP ↔ objetos de dominio",
        evidence: "professional",
      },
      {
        id: "integration",
        layer: "Integración",
        title: "REST · Service Bus",
        responsibility: "Mantiene sincronizados múltiples cores y sistemas, asegurando la consistencia del intercambio y la continuidad de los procesos.",
        tech: ["APIs REST", "Service Bus"],
        contract: "Llamadas síncronas y mensajes entre sistemas",
        evidence: "professional",
      },
      {
        id: "data",
        layer: "Persistencia",
        title: "Oracle · MongoDB",
        responsibility: "Consultas, lógica y mantenimiento de la información: SQL y PL/SQL sobre Oracle y documentos en MongoDB.",
        tech: ["Oracle", "SQL", "PL/SQL", "MongoDB"],
        contract: "SQL / bloques PL/SQL · documentos BSON",
        evidence: "professional",
      },
    ],
  },
  {
    id: "fundacion",
    label: "Full stack · Fundación Progresar",
    context: "Desarrollador Web en la Fundación Progresar, Capítulo Norte de Santander (Ago 2023 — Jun 2024).",
    evidence: "professional",
    sources: ["cv", "carta"],
    steps: [
      {
        id: "ui",
        layer: "Interfaz",
        title: "Angular",
        responsibility: "Formularios, rutas y comunicación entre componentes; asincronía con servicios y observables.",
        tech: ["Angular", "TypeScript", "RxJS"],
        contract: "Servicio Angular → HttpClient (Observable)",
        evidence: "professional",
      },
      {
        id: "api",
        layer: "Servicios",
        title: "Node.js · Express",
        responsibility: "Implementación de APIs y lógica de negocio con TypeScript y JavaScript.",
        tech: ["Node.js", "Express", "TypeScript"],
        contract: "JSON sobre HTTP ↔ modelos de acceso a datos",
        evidence: "professional",
      },
      {
        id: "orm",
        layer: "Acceso a datos",
        title: "Prisma · Mongoose",
        responsibility: "Integración de bases relacionales y no relacionales: Prisma como ORM y Mongoose como ODM.",
        tech: ["Prisma", "Mongoose"],
        contract: "Consultas tipadas · esquemas de documento",
        evidence: "professional",
      },
      {
        id: "data",
        layer: "Persistencia",
        title: "MySQL · MongoDB",
        responsibility: "Datos relacionales en MySQL y documentales en MongoDB.",
        tech: ["MySQL", "MongoDB"],
        contract: "SQL · documentos BSON",
        evidence: "professional",
      },
    ],
  },
];

export const backendSnippets: CodeSnippet[] = [
  {
    id: "spring-plsql-call",
    title: "Spring Boot invoca un paquete PL/SQL",
    language: "java",
    origin: "illustrative",
    code: `@Repository
class SyncBatchRepository {
  private final SimpleJdbcCall processBatch;

  SyncBatchRepository(JdbcTemplate jdbc) {
    this.processBatch = new SimpleJdbcCall(jdbc)
        .withCatalogName("PKG_SYNC")
        .withProcedureName("PROCESS_BATCH");
  }

  void process(long batchId) {
    processBatch.execute(Map.of("P_BATCH_ID", batchId));
  }
}`,
    note: "El servicio orquesta; la operación por conjuntos sobre los datos vive en el paquete PL/SQL (ver Ingeniería de datos).",
  },
  {
    id: "spring-error-translation",
    title: "Error de base de datos → respuesta HTTP con significado",
    language: "java",
    origin: "illustrative",
    code: `@RestControllerAdvice
class ApiErrors {
  /** ORA-20001: el paquete indica que otro proceso tiene el lote bloqueado. */
  @ExceptionHandler(UncategorizedSQLException.class)
  ResponseEntity<ProblemDetail> onSql(UncategorizedSQLException ex) {
    if (ex.getSQLException().getErrorCode() == 20001) {
      return ResponseEntity.status(HttpStatus.CONFLICT)
          .body(ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Lote en proceso"));
    }
    throw ex;
  }
}`,
    note: "Cada capa traduce los errores de la capa inferior a su propio contrato: el frontend recibe un 409, no un código ORA.",
  },
  {
    id: "express-prisma",
    title: "Express + Prisma: lectura con relación acotada",
    language: "ts",
    origin: "illustrative",
    code: `router.get("/tickets/:id", async (req, res, next) => {
  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: Number(req.params.id) },
      include: { comments: { orderBy: { createdAt: "desc" }, take: 20 } },
    });
    if (!ticket) return res.status(404).json({ error: "Ticket no encontrado" });
    res.json(ticket);
  } catch (err) {
    next(err);
  }
});`,
    note: "take: 20 evita cargar relaciones sin límite; el middleware de errores centraliza la respuesta 500.",
  },
];

export const backendTradeOffs: TradeOff[] = [
  {
    question: "¿Llamada REST síncrona o mensaje por Service Bus?",
    favors: ["REST: respuesta inmediata, contrato simple, depuración directa.", "Mensajería: desacopla disponibilidad entre sistemas, absorbe picos y permite reintentos."],
    against: ["REST: acopla la disponibilidad de ambos extremos.", "Mensajería: consistencia eventual, idempotencia obligatoria y trazabilidad más compleja."],
    criterion: "Si el usuario necesita el resultado para continuar, síncrono; si es propagación entre sistemas, mensaje con consumidor idempotente.",
  },
  {
    question: "¿Dónde validar?",
    favors: ["Interfaz: feedback inmediato.", "Servicio: única fuente de verdad de las reglas.", "Base de datos: integridad garantizada con restricciones."],
    against: ["Validar sólo en la interfaz no protege la API.", "Duplicar reglas complejas en tres capas las hace divergir."],
    criterion: "Formato en la interfaz, reglas de negocio en el servicio, invariantes de integridad como restricciones en la base de datos.",
  },
];

/* ========================================================================= */
/* Database Engineering                                                       */
/* ========================================================================= */

export const dataTechnologies: DataTechnology[] = [
  { name: "Oracle", kind: "Relacional", usage: "Consultas, lógica y mantenimiento de información en soluciones del sector asegurador (SURA México).", evidence: "professional", sources: ["cv", "carta"] },
  { name: "PL/SQL", kind: "Lenguaje", usage: "Lógica de datos y mantenimiento de información sobre Oracle.", evidence: "professional", sources: ["cv", "carta"] },
  { name: "SQL", kind: "Lenguaje", usage: "Consultas y mantenimiento de información.", evidence: "professional", sources: ["cv"] },
  { name: "MongoDB", kind: "Documental", usage: "Trabajo con MongoDB en SURA México y, vía Mongoose, en la Fundación Progresar.", evidence: "professional", sources: ["cv", "carta"] },
  { name: "MySQL", kind: "Relacional", usage: "Base relacional de las aplicaciones de la Fundación Progresar, accedida con Prisma.", evidence: "professional", sources: ["cv"] },
  { name: "Prisma", kind: "ORM / ODM", usage: "ORM para la base relacional en el backend Node.js/Express.", evidence: "professional", sources: ["cv", "carta"] },
  { name: "Mongoose", kind: "ORM / ODM", usage: "ODM para MongoDB en el backend Node.js/Express.", evidence: "professional", sources: ["cv", "carta"] },
  { name: "PostgreSQL", kind: "Relacional", usage: "Listado en competencias técnicas, sin proyecto asociado en el CV.", evidence: "skill", sources: ["cv"] },
];

/** Modelo ilustrativo (no es el esquema de ningún cliente): sincronización por lotes entre sistemas. */
export const dataModel: { entities: DataEntity[]; relations: DataRelation[] } = {
  entities: [
    {
      name: "SOURCE_SYSTEM",
      columns: [
        { name: "system_id", type: "NUMBER", key: "PK" },
        { name: "code", type: "VARCHAR2(30)", key: "UK" },
        { name: "description", type: "VARCHAR2(200)" },
      ],
    },
    {
      name: "SYNC_BATCH",
      columns: [
        { name: "batch_id", type: "NUMBER", key: "PK" },
        { name: "system_id", type: "NUMBER", key: "FK" },
        { name: "status", type: "VARCHAR2(10)" },
        { name: "created_at", type: "TIMESTAMP" },
        { name: "finished_at", type: "TIMESTAMP" },
      ],
    },
    {
      name: "SYNC_ITEM",
      columns: [
        { name: "item_id", type: "NUMBER", key: "PK" },
        { name: "batch_id", type: "NUMBER", key: "FK" },
        { name: "external_id", type: "VARCHAR2(64)" },
        { name: "payload_hash", type: "RAW(32)" },
        { name: "status", type: "VARCHAR2(10)" },
      ],
    },
    {
      name: "SYNC_ERROR",
      columns: [
        { name: "error_id", type: "NUMBER", key: "PK" },
        { name: "item_id", type: "NUMBER", key: "FK" },
        { name: "message", type: "VARCHAR2(4000)" },
        { name: "created_at", type: "TIMESTAMP" },
      ],
    },
    {
      name: "CUSTOMER_REF",
      columns: [
        { name: "external_id", type: "VARCHAR2(64)", key: "PK" },
        { name: "payload_hash", type: "RAW(32)" },
        { name: "updated_at", type: "TIMESTAMP" },
      ],
    },
  ],
  relations: [
    { from: "SOURCE_SYSTEM", to: "SYNC_BATCH", label: "origina", cardinality: "1:N" },
    { from: "SYNC_BATCH", to: "SYNC_ITEM", label: "contiene", cardinality: "1:N" },
    { from: "SYNC_ITEM", to: "SYNC_ERROR", label: "registra", cardinality: "1:N" },
    { from: "SYNC_ITEM", to: "CUSTOMER_REF", label: "actualiza (MERGE)", cardinality: "N:1" },
  ],
};

export const plsqlSnippets: CodeSnippet[] = [
  {
    id: "plsql-spec",
    title: "Especificación del paquete: el contrato público",
    language: "plsql",
    origin: "illustrative",
    code: `CREATE OR REPLACE PACKAGE pkg_sync AS
  c_pending CONSTANT VARCHAR2(10) := 'PENDING';
  c_done    CONSTANT VARCHAR2(10) := 'DONE';
  c_failed  CONSTANT VARCHAR2(10) := 'FAILED';

  e_batch_locked EXCEPTION;
  PRAGMA EXCEPTION_INIT(e_batch_locked, -54);  -- ORA-00054: recurso ocupado

  PROCEDURE process_batch(p_batch_id IN sync_batch.batch_id%TYPE);
  FUNCTION  pending_items(p_batch_id IN sync_batch.batch_id%TYPE) RETURN PLS_INTEGER;
END pkg_sync;
/`,
    note: "La especificación es lo único que ven los consumidores (servicios Java, otros paquetes): el cuerpo puede cambiar sin invalidarlos.",
  },
  {
    id: "plsql-body",
    title: "Cuerpo: bloqueo, operación por conjuntos y errores por fila",
    language: "plsql",
    origin: "illustrative",
    code: `CREATE OR REPLACE PACKAGE BODY pkg_sync AS

  FUNCTION pending_items(p_batch_id IN sync_batch.batch_id%TYPE) RETURN PLS_INTEGER IS
    l_count PLS_INTEGER;
  BEGIN
    SELECT COUNT(*) INTO l_count
      FROM sync_item
     WHERE batch_id = p_batch_id
       AND status   = c_pending;
    RETURN l_count;
  END pending_items;

  PROCEDURE log_error(p_item_id IN sync_item.item_id%TYPE, p_message IN VARCHAR2) IS
    PRAGMA AUTONOMOUS_TRANSACTION;  -- el registro sobrevive al ROLLBACK del lote
  BEGIN
    INSERT INTO sync_error (item_id, message, created_at)
    VALUES (p_item_id, SUBSTR(p_message, 1, 4000), SYSTIMESTAMP);
    COMMIT;
  END log_error;

  PROCEDURE process_batch(p_batch_id IN sync_batch.batch_id%TYPE) IS
    TYPE t_items IS TABLE OF sync_item%ROWTYPE;
    l_items t_items;
    l_batch sync_batch%ROWTYPE;
  BEGIN
    -- Bloqueo explícito: dos sesiones nunca procesan el mismo lote.
    SELECT * INTO l_batch FROM sync_batch WHERE batch_id = p_batch_id FOR UPDATE NOWAIT;

    SELECT * BULK COLLECT INTO l_items
      FROM sync_item
     WHERE batch_id = p_batch_id
       AND status   = c_pending;

    -- Un único cambio de contexto SQL ↔ PL/SQL para todo el lote.
    FORALL i IN 1 .. l_items.COUNT SAVE EXCEPTIONS
      MERGE INTO customer_ref t
      USING (SELECT l_items(i).external_id  AS external_id,
                    l_items(i).payload_hash AS payload_hash
               FROM dual) s
         ON (t.external_id = s.external_id)
      WHEN MATCHED THEN UPDATE
           SET t.payload_hash = s.payload_hash, t.updated_at = SYSTIMESTAMP
         WHERE t.payload_hash <> s.payload_hash
      WHEN NOT MATCHED THEN
           INSERT (external_id, payload_hash, updated_at)
           VALUES (s.external_id, s.payload_hash, SYSTIMESTAMP);

    UPDATE sync_item  SET status = c_done WHERE batch_id = p_batch_id AND status = c_pending;
    UPDATE sync_batch SET status = c_done, finished_at = SYSTIMESTAMP WHERE batch_id = p_batch_id;
    COMMIT;
  EXCEPTION
    WHEN e_batch_locked THEN
      RAISE_APPLICATION_ERROR(-20001, 'Lote ' || p_batch_id || ' en proceso por otra sesión');
    WHEN OTHERS THEN
      IF SQLCODE = -24381 THEN  -- errores acumulados por SAVE EXCEPTIONS
        FOR j IN 1 .. SQL%BULK_EXCEPTIONS.COUNT LOOP
          log_error(l_items(SQL%BULK_EXCEPTIONS(j).ERROR_INDEX).item_id,
                    SQLERRM(-SQL%BULK_EXCEPTIONS(j).ERROR_CODE));
        END LOOP;
      END IF;
      ROLLBACK;
      UPDATE sync_batch SET status = c_failed WHERE batch_id = p_batch_id;
      COMMIT;
      RAISE;
  END process_batch;

END pkg_sync;
/`,
    note: "Todo o nada: si una fila falla, se registran todas las filas con error (transacción autónoma) y el lote completo se revierte. En lotes muy grandes, BULK COLLECT … LIMIT acota la memoria de sesión.",
  },
  {
    id: "sql-analytic",
    title: "Consulta analítica: últimas sincronizaciones por entidad",
    language: "sql",
    origin: "illustrative",
    code: `SELECT external_id,
       status,
       finished_at,
       finished_at - LAG(finished_at) OVER (PARTITION BY external_id ORDER BY finished_at) AS since_previous
  FROM (SELECT i.external_id, b.status, b.finished_at,
               ROW_NUMBER() OVER (PARTITION BY i.external_id ORDER BY b.finished_at DESC) AS rn
          FROM sync_item i
          JOIN sync_batch b ON b.batch_id = i.batch_id
         WHERE b.created_at >= SYSTIMESTAMP - INTERVAL '7' DAY)
 WHERE rn <= 2;`,
    note: "Funciones analíticas en lugar de subconsultas correlacionadas: una sola pasada sobre los datos.",
  },
  {
    id: "sql-plan",
    title: "Analizar el plan antes de indexar",
    language: "sql",
    origin: "illustrative",
    code: `EXPLAIN PLAN FOR
SELECT item_id, external_id
  FROM sync_item
 WHERE batch_id = :batch_id
   AND status   = 'PENDING';

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'BASIC +PREDICATE'));

-- Índice compuesto alineado con el predicado más frecuente (igualdad + igualdad)
CREATE INDEX ix_sync_item_batch_status ON sync_item (batch_id, status);`,
    note: "Primero el plan (¿TABLE ACCESS FULL?), después el índice, y de nuevo el plan para confirmar el INDEX RANGE SCAN.",
  },
];

export const documentSnippets: CodeSnippet[] = [
  {
    id: "mongoose-audit",
    title: "Mongoose: traza de auditoría con índice compuesto",
    language: "ts",
    origin: "illustrative",
    code: `const auditSchema = new Schema(
  {
    entity: { type: String, required: true },
    entityId: { type: String, required: true },
    action: { type: String, enum: ["create", "update", "delete"], required: true },
    changes: { type: Map, of: Schema.Types.Mixed },
    actor: { id: String, name: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// Historial de una entidad, del cambio más reciente al más antiguo.
auditSchema.index({ entity: 1, entityId: 1, createdAt: -1 });`,
    note: "Documento inmutable (sin updatedAt) e índice que coincide exactamente con la consulta de historial.",
  },
  {
    id: "prisma-schema",
    title: "Prisma: relaciones e índices declarados en el esquema",
    language: "prisma",
    origin: "illustrative",
    code: `model Ticket {
  id        Int       @id @default(autoincrement())
  title     String
  status    Status    @default(OPEN)
  comments  Comment[]
  createdAt DateTime  @default(now())

  @@index([status, createdAt])
}

model Comment {
  id        Int      @id @default(autoincrement())
  ticket    Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  ticketId  Int
  body      String
  createdAt DateTime @default(now())

  @@index([ticketId, createdAt])
}

enum Status {
  OPEN
  CLOSED
}`,
    note: "El esquema es la fuente del cliente tipado y de las migraciones: el contrato de datos se revisa en el mismo PR que el código.",
  },
];

/** MongoDB: modelado, índices y agregación. Ilustrativo: no es el esquema de ningún cliente. */
export const mongoSnippets: CodeSnippet[] = [
  {
    id: "mongo-model",
    title: "Modelado: embeber lo que se lee junto, referenciar lo que crece sin límite",
    language: "js",
    origin: "illustrative",
    code: `// Petición registrada por una herramienta interna: se lee siempre completa → se embebe.
{
  _id: ObjectId("…"),
  environment: "QA",                 // LOCAL | DEV | QA
  method: "POST",
  path: "/v1/recurso",
  request:  { headers: { "content-type": "application/json" }, body: { /* … */ } },
  response: { status: 409, durationMs: 182, body: { code: "ERR-04" } },
  createdAt: ISODate("2026-01-15T10:20:00Z")
}

// Comentarios de una tarea: crecen sin límite → colección propia con referencia.
{ _id: ObjectId("…"), taskId: 4211, author: "…", body: "…", createdAt: ISODate("…") }`,
    note: "Un documento acotado (< 16 MB y de tamaño predecible) se embebe; una lista que crece sin techo va a su colección e índice por la referencia.",
  },
  {
    id: "mongo-indexes",
    title: "Índices: cada consulta frecuente con su índice, y caducidad automática",
    language: "js",
    origin: "illustrative",
    code: `// Historial por entorno, del más reciente al más antiguo (regla ESR: igualdad, orden, rango).
db.requests.createIndex({ environment: 1, createdAt: -1 });

// Búsqueda por ruta dentro de un entorno.
db.requests.createIndex({ environment: 1, path: 1, createdAt: -1 });

// Borradores temporales: MongoDB los elimina 30 días después de crearse.
db.drafts.createIndex({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

// Comprobación: el plan debe usar IXSCAN, no COLLSCAN.
db.requests.find({ environment: "QA" }).sort({ createdAt: -1 }).limit(50).explain("executionStats");`,
    note: "Los índices siguen a las consultas, no al revés; explain() confirma que el plan los usa antes de darlo por bueno.",
  },
  {
    id: "mongo-aggregation",
    title: "Agregación: errores por entorno y ruta en los últimos 7 días",
    language: "js",
    origin: "illustrative",
    code: `db.requests.aggregate([
  { $match: { createdAt: { $gte: new Date(Date.now() - 7 * 864e5) }, "response.status": { $gte: 400 } } },
  { $group: {
      _id: { environment: "$environment", path: "$path" },
      errors: { $sum: 1 },
      p50: { $percentile: { input: "$response.durationMs", p: [0.5], method: "approximate" } },
      lastSeen: { $max: "$createdAt" }
  } },
  { $sort: { errors: -1 } },
  { $limit: 20 },
  { $project: { _id: 0, environment: "$_id.environment", path: "$_id.path", errors: 1, p50: { $first: "$p50" }, lastSeen: 1 } }
]);`,
    note: "$match primero (usa el índice y reduce el volumen), $group después; $limit antes de $project para no proyectar lo que se descarta.",
  },
];

/** Decisiones de modelado documental: qué se elige y por qué. */
export const mongoDesignRules: { rule: string; why: string }[] = [
  { rule: "Modelar por patrón de acceso", why: "La pregunta no es «qué entidades hay», sino «qué se lee junto y con qué frecuencia»." },
  { rule: "Embeber agregados acotados", why: "Una lectura trae todo lo necesario y la escritura del documento es atómica." },
  { rule: "Referenciar listas sin techo", why: "Evita documentos que crecen hasta el límite de 16 MB y reescrituras completas." },
  { rule: "Índices compuestos con la regla ESR", why: "Igualdad, después orden y después rango: el índice sirve al filtro y al sort a la vez." },
  { rule: "Validación con $jsonSchema o en el ODM", why: "Flexible no es sin contrato: Mongoose o el validador de la colección rechazan documentos mal formados." },
  { rule: "TTL para datos temporales", why: "Borradores, cachés y sesiones caducan solos, sin procesos de limpieza." },
];

export const dataTradeOffs: TradeOff[] = [
  {
    question: "¿Lógica en PL/SQL o en el servicio?",
    favors: ["Cerca de los datos: operaciones por conjuntos sin viajes de red.", "Una sola transacción para reglas de integridad complejas.", "Reutilizable por cualquier consumidor de la base."],
    against: ["Pruebas y versionado más costosos que en el servicio.", "Acoplamiento al motor.", "Escalar la base es más caro que escalar servicios."],
    criterion: "Operaciones intensivas en datos y transaccionales, en PL/SQL; orquestación, integraciones y reglas que cambian a menudo, en el servicio.",
  },
  {
    question: "¿Relacional o documental?",
    favors: ["Relacional: integridad referencial, transacciones y consultas ad hoc.", "Documental: agregados que se leen juntos, esquemas que evolucionan, escritura de alto volumen."],
    against: ["Relacional: rigidez ante estructuras muy variables.", "Documental: relaciones y transacciones entre documentos más costosas."],
    criterion: "Se elige por el patrón de acceso: qué se lee junto y qué debe ser consistente al mismo tiempo.",
  },
  {
    question: "¿ORM o SQL explícito?",
    favors: ["ORM (Prisma/Mongoose): tipos, migraciones y productividad en CRUD.", "SQL explícito: control total del plan de ejecución."],
    against: ["ORM: consultas generadas difíciles de optimizar en casos complejos.", "SQL explícito: más código y sin tipos por defecto."],
    criterion: "ORM por defecto; SQL explícito o procedimientos donde el plan de ejecución importa.",
  },
];

/* ========================================================================= */
/* Frontend Engineering                                                       */
/* ========================================================================= */

/**
 * Prácticas frontend: problema que resuelven, cómo se aplican y dónde comprobarlo.
 * `professional` cita la experiencia documentada; `demos` enlaza código ejecutable de
 * este portafolio. `evidence` es el nivel más alto disponible.
 */
export const frontendPractices: FrontendPractice[] = [
  {
    id: "components",
    name: "Component Engineering · Atomic Design",
    problem: "Interfaces que crecen por copia: cada pantalla reinventa botones, formularios y estados.",
    approach: "Átomos y moléculas con API mínima y composición (compound components, slots, snippets) en lugar de props booleanas que se multiplican.",
    professional: "Arquitectura modular, componentes reutilizables y Atomic Design en aplicaciones de SURA México.",
    demos: [
      { label: "Compound components (React)", href: "/lab/react#components" },
      { label: "Slots y defineModel (Vue)", href: "/lab/vue#cases" },
      { label: "Snippets (Svelte)", href: "/lab/svelte#cases" },
    ],
    evidence: "professional",
  },
  {
    id: "design-systems",
    name: "Design Systems · Design Tokens",
    problem: "Cinco aplicaciones (host y cuatro microfrontends) y ocho paletas (más una personalizada) que deben verse como un solo producto.",
    approach: "Tokens semánticos CSS como única fuente, proyectados a Tailwind y Bootstrap; el tema se cambia con atributos en <html> y un test mide el contraste AA.",
    professional: "SDKs y librerías internas para mantener la consistencia técnica y visual entre aplicaciones.",
    demos: [
      { label: "Selector de tema (cabecera)", href: "/responsive" },
      { label: "Tokens y ADR-004", href: "/architecture" },
    ],
    evidence: "professional",
  },
  {
    id: "microfrontends",
    name: "Microfrontends · comunicación entre aplicaciones",
    problem: "Integrar equipos o tecnologías distintas sin acoplar sus despliegues ni sus estilos.",
    approach: "Host que orquesta iframes aislados mediante un protocolo postMessage versionado, validado por origin, source y esquema.",
    professional: "Proyectos Angular orientados a arquitecturas de microfrontends (experiencia complementaria).",
    demos: [
      { label: "Bus de mensajes en vivo", href: "/lab/react" },
      { label: "Diagramas de secuencia y ADR-001", href: "/architecture" },
    ],
    evidence: "complementary",
  },
  {
    id: "state",
    name: "State Management",
    problem: "Estado duplicado entre componentes y efectos que se disparan en cascada.",
    approach: "Estado local por defecto; estado compartido con la primitiva idiomática de cada framework (Context, signals, composables, runes) antes que una librería global.",
    professional: null,
    demos: [
      { label: "Signals + store (Angular)", href: "/lab/angular#cases" },
      { label: "Clases reactivas con runes (Svelte)", href: "/lab/svelte#cases" },
      { label: "ADR-005: sin Pinia", href: "/architecture" },
    ],
    evidence: "demo",
  },
  {
    id: "forms",
    name: "Formularios dinámicos",
    problem: "Formularios corporativos extensos cuyas reglas cambian más rápido que el código.",
    approach: "Formularios dirigidos por esquema o gestionados (Form.io), con validación declarativa y mensajes accesibles.",
    professional: "Soluciones basadas en Form.io integradas con servicios y flujos de negocio (SURA México).",
    demos: [
      { label: "Formulario por esquema (Vue)", href: "/lab/vue#cases" },
      { label: "Reactive Forms (Angular)", href: "/lab/angular#cases" },
    ],
    evidence: "professional",
  },
  {
    id: "performance",
    name: "Performance · rendering strategies",
    problem: "Listas largas, filtros que bloquean la escritura y JavaScript que no hace falta en la primera carga.",
    approach: "Prerender estático con shell + streaming en Next.js, carga por ruta de los microfrontends, virtualización y render diferido medidos.",
    professional: "Optimización de rendimiento en estructuras frontend escalables (Nelumbo, 2024).",
    demos: [
      { label: "useDeferredValue + memo (React)", href: "/lab/react#performance" },
      { label: "Lista virtualizada (Svelte)", href: "/lab/svelte#cases" },
      { label: "ref vs shallowRef medido (Vue)", href: "/lab/vue#cases" },
    ],
    evidence: "professional",
  },
  {
    id: "lazy",
    name: "Lazy loading · resiliencia",
    problem: "Un módulo que falla o tarda no debe bloquear la página entera.",
    approach: "Suspense + lazy, límites de error por zona y estados de carga y error diseñados, no improvisados.",
    professional: null,
    demos: [
      { label: "Suspense + Error Boundaries (React)", href: "/lab/react#resilience" },
      { label: "svelte:boundary (Svelte)", href: "/lab/svelte#cases" },
      { label: "Rutas lazy + guards (Angular)", href: "/lab/angular#architecture" },
    ],
    evidence: "demo",
  },
  {
    id: "a11y",
    name: "Accesibilidad · responsive",
    problem: "Una interfaz que sólo funciona con ratón, en escritorio y con buena vista excluye usuarios y clientes.",
    approach: "HTML semántico, foco visible, reduced-motion, auditoría axe en ambos modos y barrido de overflow de 320 a 1920 px.",
    professional: null,
    demos: [
      { label: "Responsive Lab", href: "/responsive" },
      { label: "Estrategia de testing", href: "/architecture" },
    ],
    evidence: "demo",
  },
];
