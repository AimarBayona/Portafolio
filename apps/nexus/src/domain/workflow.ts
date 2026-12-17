import { can, type RolePermissions } from "./permissions";
import type { CaseRecord, CaseStatus, Permission, User } from "./types";

export const STATUS_LABEL: Record<CaseStatus, string> = {
  draft: "Borrador",
  submitted: "Enviado",
  in_review: "En revisión",
  info_requested: "Requiere información",
  approved: "Aprobado",
  rejected: "Rechazado",
  closed: "Cerrado",
};

/** Orden del proceso, para barras de progreso y gráficas. */
export const STATUS_ORDER: CaseStatus[] = ["draft", "submitted", "in_review", "info_requested", "approved", "rejected", "closed"];
export const FINAL_STATUSES: readonly CaseStatus[] = ["approved", "rejected", "closed"];
export const isOpen = (s: CaseStatus) => s !== "draft" && !FINAL_STATUSES.includes(s);

export type TransitionId = "submit" | "take" | "request_info" | "respond" | "approve" | "reject" | "close";

export type Transition = {
  id: TransitionId;
  label: string;
  from: CaseStatus[];
  to: CaseStatus;
  /** Permiso exigido; `owner` = sólo quien creó la solicitud. */
  requires: Permission | "owner";
  /** Sólo la persona asignada puede ejecutarla. */
  assigneeOnly?: boolean;
  requiresComment?: boolean;
  tone: "primary" | "neutral" | "danger";
};

export const TRANSITIONS: Transition[] = [
  { id: "submit", label: "Enviar solicitud", from: ["draft"], to: "submitted", requires: "owner", tone: "primary" },
  { id: "take", label: "Tomar para revisión", from: ["submitted"], to: "in_review", requires: "case.review", tone: "primary" },
  { id: "request_info", label: "Pedir información", from: ["in_review"], to: "info_requested", requires: "case.review", assigneeOnly: true, requiresComment: true, tone: "neutral" },
  { id: "respond", label: "Responder y reenviar", from: ["info_requested"], to: "in_review", requires: "owner", requiresComment: true, tone: "primary" },
  { id: "approve", label: "Aprobar", from: ["in_review"], to: "approved", requires: "case.decide", tone: "primary" },
  { id: "reject", label: "Rechazar", from: ["in_review"], to: "rejected", requires: "case.decide", requiresComment: true, tone: "danger" },
  { id: "close", label: "Cerrar expediente", from: ["approved", "rejected"], to: "closed", requires: "case.close", tone: "neutral" },
];

/** Transiciones que `user` puede ejecutar ahora sobre `c`. Única fuente de verdad para UI y API. */
export function availableTransitions(c: CaseRecord, user: User, perms: RolePermissions): Transition[] {
  return TRANSITIONS.filter((t) => {
    if (!t.from.includes(c.status)) return false;
    if (t.requires === "owner") return c.requesterId === user.id;
    if (!can(user, t.requires, perms)) return false;
    if (t.assigneeOnly && c.assigneeId !== user.id && user.role !== "supervisor" && user.role !== "admin") return false;
    return true;
  });
}

export class WorkflowError extends Error {}

/** Aplica una transición validando estado, permisos y comentario. No muta `c`. */
export function applyTransition(c: CaseRecord, id: TransitionId, user: User, perms: RolePermissions, comment: string, now: Date, slaHours: number): CaseRecord {
  const t = availableTransitions(c, user, perms).find((x) => x.id === id);
  if (!t) throw new WorkflowError(`La acción no está permitida en el estado «${STATUS_LABEL[c.status]}» para tu rol.`);
  if (t.requiresComment && !comment.trim()) throw new WorkflowError("Esta acción exige un comentario.");
  const at = now.toISOString();
  const next: CaseRecord = { ...c, status: t.to, updatedAt: at, version: c.version + 1 };
  if (id === "submit") {
    next.submittedAt = at;
    next.dueAt = new Date(now.getTime() + slaHours * 3_600_000).toISOString();
  }
  if (id === "take") next.assigneeId = user.id;
  if (t.to === "approved" || t.to === "rejected") next.resolvedAt = at;
  return next;
}

/** Vence el SLA si sigue abierto y la fecha límite ya pasó. */
export function isOverdue(c: CaseRecord, now: Date): boolean {
  return isOpen(c.status) && c.dueAt !== null && new Date(c.dueAt).getTime() < now.getTime();
}

/** Horas restantes (negativas si vencido) o null si no aplica. */
export function hoursLeft(c: CaseRecord, now: Date): number | null {
  if (!isOpen(c.status) || !c.dueAt) return null;
  return (new Date(c.dueAt).getTime() - now.getTime()) / 3_600_000;
}
