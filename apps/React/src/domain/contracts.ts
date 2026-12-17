/* Contratos de la API de ATLAS (/api/atlas). Esquemas Zod compartidos por el servidor, que valida
   cada entrada, y la interfaz, que tipa las respuestas. Independientes del runtime: la misma forma
   puede servirla mañana otro backend. */
import { z } from "zod";
import type { Activity, CaseRecord, Category, FormDef, Permission, Role, User } from "./types.js";
import type { TransitionId } from "./workflow.js";

const scalar = z.union([z.string().max(2000), z.number().finite(), z.boolean(), z.null()]);
export const FormValuesSchema = z.record(z.string().max(60), z.union([scalar, z.array(z.record(z.string().max(60), scalar)).max(20)]));

export const PrioritySchema = z.enum(["low", "medium", "high", "critical"]);
export const TransitionIdSchema = z.enum(["submit", "take", "request_info", "resume", "approve", "reject", "close"]);

export const SessionStartSchema = z.object({ userId: z.string().min(1).max(40), newWorkspace: z.boolean().optional() }).strict();

export const CaseCreateSchema = z
  .object({ categoryId: z.string().min(1).max(40), title: z.string().trim().min(3).max(160), priority: PrioritySchema, data: FormValuesSchema })
  .strict();

export const CasePatchSchema = z
  .object({ title: z.string().trim().min(3).max(160).optional(), priority: PrioritySchema.optional(), data: FormValuesSchema.optional() })
  .strict();

export const TransitionSchema = z.object({ transition: TransitionIdSchema, comment: z.string().max(2000).default("") }).strict();
export const AssignSchema = z.object({ assigneeId: z.string().min(1).max(40).nullable() }).strict();
export const CommentSchema = z.object({ message: z.string().trim().min(1).max(2000) }).strict();

export const CaseViewSchema = z.enum(["all", "open", "mine", "assigned", "overdue", "drafts"]);
export const CaseListQuerySchema = z.object({
  view: CaseViewSchema.default("all"),
  status: z.enum(["submitted", "in_review", "info_requested", "approved", "rejected", "closed", "draft"]).optional(),
  category: z.string().max(40).optional(),
  q: z.string().trim().max(80).optional(),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export type CaseView = z.infer<typeof CaseViewSchema>;
export type CaseListQuery = z.input<typeof CaseListQuerySchema>;

/* ---------- Respuestas ---------- */

export type Persona = Pick<User, "id" | "name" | "role" | "team">;

export type SessionInfo = {
  user: User;
  permissions: Permission[];
  workspace: { id: string; expiresAt: string };
  expiresAt: string;
};

export type Meta = {
  categories: Category[];
  forms: Record<string, FormDef>;
  users: User[];
  rolePermissions: Record<Role, Permission[]>;
};

export type CaseItem = CaseRecord & { overdue: boolean };
export type CasePage = { items: CaseItem[]; nextCursor: string | null; total: number };
export type CaseSummary = Record<CaseView, number>;

export type TransitionOption = { id: TransitionId; label: string; tone: "primary" | "neutral" | "danger"; requiresComment: boolean; blocked: string | null };

export type CaseDetail = {
  case: CaseItem;
  activity: Activity[];
  transitions: TransitionOption[];
  canEdit: boolean;
  canAssign: boolean;
  canComment: boolean;
  assignees: Pick<User, "id" | "name" | "team">[];
};

export type AuditItem = { id: string; at: string; actorId: string; action: string; target: string; detail: Record<string, unknown>; correlationId: string | null };
export type AuditPage = { items: AuditItem[]; nextCursor: string | null };

export type Usage = { bytes: number; rows: number; quota: number };

export type Problem = { type: string; title: string; status: number; detail?: string; correlationId?: string; errors?: Record<string, string> };
