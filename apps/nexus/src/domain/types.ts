/* Modelo de dominio de NEXUS. Datos sintéticos de una empresa ficticia («Grupo Aster»). */

export type Role = "requester" | "analyst" | "supervisor" | "admin";

export type Permission =
  | "case.create"
  | "case.viewAll"
  | "case.review"
  | "case.decide"
  | "case.close"
  | "case.assign"
  | "admin.users"
  | "admin.catalog"
  | "admin.roles"
  | "audit.view";

export type User = { id: string; name: string; email: string; role: Role; team: string; active: boolean };

export type CaseStatus = "draft" | "submitted" | "in_review" | "info_requested" | "approved" | "rejected" | "closed";
export type Priority = "low" | "medium" | "high" | "critical";

export type Category = { id: string; name: string; description: string; slaHours: number; active: boolean };

export type Attachment = { id: string; name: string; size: number; type: string; uploadedAt: string; uploadedBy: string };

export type CaseRecord = {
  id: string;
  title: string;
  categoryId: string;
  status: CaseStatus;
  priority: Priority;
  requesterId: string;
  assigneeId: string | null;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  resolvedAt: string | null;
  dueAt: string | null;
  data: FormValues;
  amount: number | null;
  attachments: Attachment[];
  /** Control de concurrencia optimista: cada escritura incrementa la versión. */
  version: number;
};

export type ActivityKind = "created" | "updated" | "transition" | "comment" | "assigned" | "attachment";
export type Activity = { id: string; caseId: string; at: string; actorId: string; kind: ActivityKind; from?: CaseStatus; to?: CaseStatus; message?: string };

export type NotificationKind = "assignment" | "status" | "comment" | "sla";
export type AppNotification = { id: string; userId: string; at: string; kind: NotificationKind; caseId: string; title: string; read: boolean };
export type NotificationPrefs = Record<NotificationKind, boolean>;

export type AuditEntry = { id: string; at: string; actorId: string; action: string; target: string; detail: string };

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
  /** Ancho en la rejilla de dos columnas. */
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

export type FormDef = { categoryId: string; sections: SectionDef[]; /** Importe derivado de los datos, si aplica. */ amount?: (v: FormValues) => number | null };
