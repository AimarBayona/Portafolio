/**
 * Intercambio de datos de negocio entre microfrontends (Angular ↔ React) a través del host.
 *
 * Los frames nunca hablan entre sí: cada uno envía RECORD_PUSH al host y recibe RECORD_STATE.
 * El host es la única fuente de verdad: valida el registro, controla la concurrencia con un
 * número de revisión (bloqueo optimista) y reenvía el estado aceptado al resto de frames.
 *
 * Dos niveles de validación, a propósito separados:
 *  1. Contrato del mensaje (messages.ts): sobre, tipo y forma; si falla, el mensaje se descarta.
 *  2. Reglas del registro (`validateRecord`): el host contesta `rejected` con los motivos, para
 *     que el frame se los muestre al usuario. Así un dato inválido nunca llega al otro frame.
 *
 * El registro es ficticio (una solicitud de cambio de demostración): no hay datos reales.
 */

export const RECORD_PRIORITIES = ["baja", "media", "alta"] as const;
export const RECORD_STATUSES = ["borrador", "en-revision", "aprobada"] as const;
export type RecordPriority = (typeof RECORD_PRIORITIES)[number];
export type RecordStatus = (typeof RECORD_STATUSES)[number];

export type SharedRecord = {
  /** Identificador estable, `SOL-000`. */
  id: string;
  title: string;
  priority: RecordPriority;
  status: RecordStatus;
  /** Esfuerzo estimado en horas (entero, 1–400). */
  estimate: number;
  /** Último editor: la app que originó la revisión vigente. */
  updatedBy: "host" | "angular" | "react";
};

/** Resultado que el host comunica a un frame tras un RECORD_PUSH, o al difundir un cambio. */
export const RECORD_SYNC_STATUSES = ["synced", "rejected", "conflict"] as const;
export type RecordSyncStatus = (typeof RECORD_SYNC_STATUSES)[number];

export const INITIAL_RECORD: Readonly<SharedRecord> = Object.freeze({
  id: "SOL-001",
  title: "Añadir filtro por estado al listado de solicitudes",
  priority: "media",
  status: "borrador",
  estimate: 8,
  updatedBy: "host",
});

const ID = /^SOL-\d{3}$/;
const EDITORS = ["host", "angular", "react"] as const;

function isRecordObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Reglas del registro. Devuelve los motivos legibles de rechazo (vacío = válido).
 * Campos desconocidos invalidan el registro: el contrato es cerrado.
 */
export function explainRecord(value: unknown): string[] {
  if (!isRecordObject(value)) return ["El registro no es un objeto."];
  const errors: string[] = [];
  const known = ["id", "title", "priority", "status", "estimate", "updatedBy"];
  const unknown = Object.keys(value).filter((k) => !known.includes(k));
  if (unknown.length) errors.push(`Campos no definidos en el contrato: ${unknown.join(", ")}.`);
  if (typeof value["id"] !== "string" || !ID.test(value["id"])) errors.push("id debe tener el formato SOL-000.");
  const title = value["title"];
  if (typeof title !== "string" || title.trim().length < 5 || title.length > 90) errors.push("title debe tener entre 5 y 90 caracteres.");
  if (!(RECORD_PRIORITIES as readonly unknown[]).includes(value["priority"])) errors.push(`priority debe ser ${RECORD_PRIORITIES.join(", ")}.`);
  if (!(RECORD_STATUSES as readonly unknown[]).includes(value["status"])) errors.push(`status debe ser ${RECORD_STATUSES.join(", ")}.`);
  const estimate = value["estimate"];
  if (typeof estimate !== "number" || !Number.isInteger(estimate) || estimate < 1 || estimate > 400) errors.push("estimate debe ser un entero entre 1 y 400.");
  if (!(EDITORS as readonly unknown[]).includes(value["updatedBy"])) errors.push("updatedBy no es una aplicación conocida.");
  // Regla cruzada (entre campos): lo aprobado y urgente debe ser abordable en una iteración.
  if (value["status"] === "aprobada" && value["priority"] === "alta" && typeof estimate === "number" && estimate > 200)
    errors.push("Una solicitud aprobada de prioridad alta no puede superar 200 h: divídela antes de aprobarla.");
  return errors;
}

export function isSharedRecord(value: unknown): value is SharedRecord {
  return explainRecord(value).length === 0;
}

export function isRecordSyncStatus(value: unknown): value is RecordSyncStatus {
  return typeof value === "string" && (RECORD_SYNC_STATUSES as readonly string[]).includes(value);
}

/** Forma mínima de `record` en el sobre: objeto pequeño. Las reglas las aplica el host. */
export function isRecordEnvelope(value: unknown): value is Record<string, unknown> {
  if (!isRecordObject(value)) return false;
  try {
    return JSON.stringify(value).length <= 2_000;
  } catch {
    return false;
  }
}

export type RecordDecision =
  | { status: "synced"; record: SharedRecord; revision: number }
  | { status: "rejected"; record: SharedRecord; revision: number; reasons: string[] }
  | { status: "conflict"; record: SharedRecord; revision: number; reasons: string[] };

/**
 * Decisión pura del host ante un RECORD_PUSH. Bloqueo optimista: el frame declara sobre qué
 * revisión editó (`baseRevision`); si otro frame publicó antes, se rechaza como conflicto y se
 * devuelve el registro vigente para que el usuario decida. Nunca se pisa un cambio ajeno.
 */
export function decideRecordPush(
  current: { record: SharedRecord; revision: number },
  push: { record: unknown; baseRevision: number; from: "angular" | "react" },
): RecordDecision {
  const reasons = explainRecord(push.record);
  if (reasons.length) return { status: "rejected", record: current.record, revision: current.revision, reasons };
  if (push.baseRevision !== current.revision)
    return {
      status: "conflict",
      record: current.record,
      revision: current.revision,
      reasons: [`Editaste la revisión ${push.baseRevision}, pero la vigente es la ${current.revision}.`],
    };
  const record = { ...(push.record as SharedRecord), updatedBy: push.from };
  return { status: "synced", record, revision: current.revision + 1 };
}
