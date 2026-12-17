import { can, OPERATOR_APPROVAL_LIMIT, type RolePermissions } from "./permissions.js";
import type { CaseRecord, CaseStatus, Permission, User } from "./types.js";

export const STATUS_LABEL: Record<CaseStatus, string> = {
  draft: "Borrador",
  submitted: "Enviado",
  in_review: "En revisión",
  info_requested: "Requiere información",
  approved: "Aprobado",
  rejected: "Rechazado",
  closed: "Cerrado",
};

export const STATUS_ORDER: CaseStatus[] = ["draft", "submitted", "in_review", "info_requested", "approved", "rejected", "closed"];
export const FINAL_STATUSES: readonly CaseStatus[] = ["approved", "rejected", "closed"];
export const isOpen = (s: CaseStatus) => s !== "draft" && !FINAL_STATUSES.includes(s);

export type TransitionId = "submit" | "take" | "request_info" | "resume" | "approve" | "reject" | "close";

export type Transition = {
  id: TransitionId;
  label: string;
  from: CaseStatus[];
  to: CaseStatus;
  requires: Permission;
  /** Sólo quien creó el expediente. */
  creatorOnly?: boolean;
  /** Sólo la persona asignada (o un administrador). */
  assigneeOnly?: boolean;
  /** Segregación de funciones: quien creó el expediente no puede decidirlo. */
  notCreator?: boolean;
  requiresComment?: boolean;
  tone: "primary" | "neutral" | "danger";
};

export const TRANSITIONS: Transition[] = [
  { id: "submit", label: "Enviar a revisión", from: ["draft"], to: "submitted", requires: "case.create", creatorOnly: true, tone: "primary" },
  { id: "take", label: "Tomar para revisión", from: ["submitted"], to: "in_review", requires: "case.transition", notCreator: true, tone: "primary" },
  { id: "request_info", label: "Pedir información", from: ["in_review"], to: "info_requested", requires: "case.transition", assigneeOnly: true, requiresComment: true, tone: "neutral" },
  { id: "resume", label: "Información aportada", from: ["info_requested"], to: "in_review", requires: "case.edit", creatorOnly: true, requiresComment: true, tone: "primary" },
  { id: "approve", label: "Aprobar", from: ["in_review"], to: "approved", requires: "case.approve", notCreator: true, tone: "primary" },
  { id: "reject", label: "Rechazar", from: ["in_review"], to: "rejected", requires: "case.approve", notCreator: true, requiresComment: true, tone: "danger" },
  { id: "close", label: "Cerrar expediente", from: ["approved", "rejected"], to: "closed", requires: "case.transition", tone: "neutral" },
];

type Actor = Pick<User, "id" | "role" | "active">;
type CaseLike = Pick<CaseRecord, "status" | "createdBy" | "assigneeId" | "amount">;

/** Por qué una transición no está disponible (o null si lo está). Única fuente de verdad para interfaz y API. */
export function blockReason(t: Transition, c: CaseLike, user: Actor, perms: RolePermissions): string | null {
  if (!t.from.includes(c.status)) return "No aplica en el estado actual.";
  if (!can(user, t.requires, perms)) return "Tu rol no tiene permiso.";
  if (t.creatorOnly && c.createdBy !== user.id) return "Sólo quien creó el expediente.";
  if (t.assigneeOnly && c.assigneeId !== user.id && user.role !== "admin") return "Sólo la persona asignada.";
  if (t.notCreator && c.createdBy === user.id) return "Segregación de funciones: no puedes revisar ni decidir un expediente que creaste.";
  if (t.id === "take" && c.assigneeId && c.assigneeId !== user.id && user.role !== "admin") return "Está asignado a otra persona.";
  if (t.id === "approve" && user.role !== "admin" && (c.amount ?? 0) > OPERATOR_APPROVAL_LIMIT) return "Supera el límite de aprobación del operador.";
  return null;
}

export function availableTransitions(c: CaseLike, user: Actor, perms: RolePermissions): Transition[] {
  return TRANSITIONS.filter((t) => blockReason(t, c, user, perms) === null);
}

export class WorkflowError extends Error {}

/** Aplica una transición validando estado, permisos, reglas y comentario. No muta `c`. */
export function applyTransition<C extends CaseRecord>(c: C, id: TransitionId, user: Actor, perms: RolePermissions, comment: string, now: Date, slaHours: number): C {
  const t = TRANSITIONS.find((x) => x.id === id);
  if (!t) throw new WorkflowError("Transición desconocida.");
  const reason = blockReason(t, c, user, perms);
  if (reason) throw new WorkflowError(reason);
  if (t.requiresComment && !comment.trim()) throw new WorkflowError("Esta acción exige un comentario.");
  const at = now.toISOString();
  const next: C = { ...c, status: t.to, updatedAt: at, version: c.version + 1 };
  if (id === "submit") {
    next.submittedAt = at;
    next.dueAt = new Date(now.getTime() + slaHours * 3_600_000).toISOString();
  }
  if (id === "take" && !c.assigneeId) next.assigneeId = user.id;
  if (t.to === "approved" || t.to === "rejected") next.resolvedAt = at;
  return next;
}

export function isOverdue(c: Pick<CaseRecord, "status" | "dueAt">, now: Date): boolean {
  return isOpen(c.status) && c.dueAt !== null && new Date(c.dueAt).getTime() < now.getTime();
}
