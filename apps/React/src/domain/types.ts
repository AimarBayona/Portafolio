/* Modelo de dominio de ATLAS. Lo comparten la interfaz y el servidor (api/). Datos sintéticos de
   «Grupo Aster», una empresa ficticia. Importaciones con extensión .js: el servidor corre como ESM. */

export type Role = "admin" | "operator" | "viewer";

export type Permission =
  | "case.read"
  | "case.create"
  | "case.edit"
  | "case.assign"
  | "case.transition"
  | "case.approve"
  | "audit.read"
  | "admin.users"
  | "admin.roles"
  | "admin.catalog"
  | "workspace.reset";

export type User = { id: string; name: string; email: string; role: Role; team: string; active: boolean };

export type CaseStatus = "draft" | "submitted" | "in_review" | "info_requested" | "approved" | "rejected" | "closed";
export type Priority = "low" | "medium" | "high" | "critical";

export type Category = { id: string; name: string; description: string; slaHours: number; active: boolean };

export type CaseRecord = {
  id: string;
  title: string;
  categoryId: string;
  status: CaseStatus;
  priority: Priority;
  createdBy: string;
  assigneeId: string | null;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  resolvedAt: string | null;
  dueAt: string | null;
  data: FormValues;
  amount: number | null;
  /** Control de concurrencia optimista: cada escritura incrementa la versión (ETag / If-Match). */
  version: number;
};

export type ActivityKind = "created" | "updated" | "transition" | "comment" | "assigned";
export type Activity = { id: string; caseId: string; at: string; actorId: string; kind: ActivityKind; from?: CaseStatus | null; to?: CaseStatus | null; message?: string | null };

export type AuditEntry = { id: string; at: string; actorId: string; action: string; target: string; detail: Record<string, unknown>; correlationId: string | null };

/* ---------- Formularios ---------- */

export type FieldValue = string | number | boolean | null | undefined;
export type RepeatValue = Record<string, FieldValue>[];
export type FormValues = Record<string, FieldValue | RepeatValue>;

export type Condition = { field: string; equals?: FieldValue; in?: FieldValue[]; truthy?: boolean };

export type FieldType = "text" | "textarea" | "number" | "currency" | "date" | "select" | "email" | "checkbox";

export type FieldDef = {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: { regex: string; message: string };
  options?: readonly string[];
  help?: string;
  visibleWhen?: Condition;
  /** No puede ser posterior a hoy (fechas). */
  notFuture?: boolean;
  /** Validación asíncrona contra el servicio. */
  asyncCheck?: "supplierTaxId";
  /** Ocupa las dos columnas de la rejilla. */
  wide?: boolean;
};

export type SectionDef = {
  id: string;
  title: string;
  description?: string;
  fields: FieldDef[];
  visibleWhen?: Condition;
  repeatable?: { min: number; max: number; itemLabel: string };
};

/** Importe derivado de los datos, declarativo para poder servirse como JSON. */
export type AmountRule = { kind: "field"; key: string } | { kind: "lines"; section: string; qty: string; price: string };

export type FormDef = { categoryId: string; sections: SectionDef[]; amount?: AmountRule };
