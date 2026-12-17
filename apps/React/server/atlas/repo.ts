/* Acceso a datos de ATLAS. Toda consulta corre dentro de tx({ workspaceId }): RLS limita las filas
   al espacio de la sesión, y además cada sentencia filtra por workspace_id explícitamente. */
import type { RolePermissions } from "../../src/domain/permissions.js";
import type { Activity, CaseRecord, Category, FormValues, Permission, Role, User } from "../../src/domain/types.js";
import type { Db } from "../db/pool.js";

const CASE_COLS = "id, title, category_id, status, priority, created_by, assignee_id, created_at, updated_at, submitted_at, resolved_at, due_at, data, amount, version";

type CaseRow = {
  id: string;
  title: string;
  category_id: string;
  status: CaseRecord["status"];
  priority: CaseRecord["priority"];
  created_by: string;
  assignee_id: string | null;
  created_at: Date;
  updated_at: Date;
  submitted_at: Date | null;
  resolved_at: Date | null;
  due_at: Date | null;
  data: FormValues;
  amount: string | null;
  version: number;
};

const iso = (d: Date | null) => (d ? d.toISOString() : null);

export function toCase(r: CaseRow): CaseRecord {
  return {
    id: r.id,
    title: r.title,
    categoryId: r.category_id,
    status: r.status,
    priority: r.priority,
    createdBy: r.created_by,
    assigneeId: r.assignee_id,
    createdAt: r.created_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
    submittedAt: iso(r.submitted_at),
    resolvedAt: iso(r.resolved_at),
    dueAt: iso(r.due_at),
    data: r.data,
    amount: r.amount === null ? null : Number(r.amount),
    version: r.version,
  };
}

export async function getUsers(db: Db, ws: string): Promise<User[]> {
  const r = await db.query<User>("SELECT id, name, email, role, team, active FROM atlas.app_user WHERE workspace_id = $1 ORDER BY name", [ws]);
  return r.rows;
}

export async function getUser(db: Db, ws: string, id: string): Promise<User | null> {
  const r = await db.query<User>("SELECT id, name, email, role, team, active FROM atlas.app_user WHERE workspace_id = $1 AND id = $2", [ws, id]);
  return r.rows[0] ?? null;
}

export async function getRolePermissions(db: Db, ws: string): Promise<RolePermissions> {
  const r = await db.query<{ role: Role; permissions: Permission[] }>("SELECT role, permissions FROM atlas.role_permission WHERE workspace_id = $1", [ws]);
  const out: RolePermissions = { admin: [], operator: [], viewer: [] };
  for (const row of r.rows) out[row.role] = row.permissions;
  return out;
}

export async function getCategories(db: Db, ws: string): Promise<Category[]> {
  const r = await db.query<{ id: string; name: string; description: string; sla_hours: number; active: boolean }>(
    "SELECT id, name, description, sla_hours, active FROM atlas.category WHERE workspace_id = $1 ORDER BY name",
    [ws],
  );
  return r.rows.map((c) => ({ id: c.id, name: c.name, description: c.description, slaHours: c.sla_hours, active: c.active }));
}

export async function getCase(db: Db, ws: string, id: string, forUpdate = false): Promise<CaseRecord | null> {
  const r = await db.query<CaseRow>(`SELECT ${CASE_COLS} FROM atlas.case_file WHERE workspace_id = $1 AND id = $2${forUpdate ? " FOR UPDATE" : ""}`, [ws, id]);
  return r.rows[0] ? toCase(r.rows[0]) : null;
}

export type ListFilter = { viewer: string; view: string; status?: string | undefined; category?: string | undefined; q?: string | undefined; cursor?: { updatedAt: string; id: string } | undefined; limit: number };

/** Condiciones compartidas por la lista y los totales. Los borradores sólo los ve quien los crea. */
function where(f: ListFilter, params: unknown[]): string {
  const p = (v: unknown) => `$${params.push(v)}`;
  const c = ["workspace_id = current_setting('app.workspace_id')::uuid", `(status <> 'draft' OR created_by = ${p(f.viewer)})`];
  if (f.view === "open") c.push("status IN ('submitted', 'in_review', 'info_requested')");
  if (f.view === "mine") c.push(`created_by = ${p(f.viewer)}`);
  if (f.view === "assigned") c.push(`assignee_id = ${p(f.viewer)} AND status IN ('submitted', 'in_review', 'info_requested')`);
  if (f.view === "overdue") c.push("status IN ('submitted', 'in_review', 'info_requested') AND due_at < now()");
  if (f.view === "drafts") c.push(`status = 'draft' AND created_by = ${p(f.viewer)}`);
  if (f.status) c.push(`status = ${p(f.status)}`);
  if (f.category) c.push(`category_id = ${p(f.category)}`);
  if (f.q) {
    const like = `%${f.q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    const ph = p(like);
    c.push(`(title ILIKE ${ph} OR id ILIKE ${ph})`);
  }
  return c.join(" AND ");
}

export async function listCases(db: Db, f: ListFilter): Promise<{ items: CaseRecord[]; total: number; next: { updatedAt: string; id: string } | null }> {
  const countParams: unknown[] = [];
  const total = Number((await db.query<{ n: string }>(`SELECT count(*) AS n FROM atlas.case_file WHERE ${where(f, countParams)}`, countParams)).rows[0]?.n ?? 0);
  const params: unknown[] = [];
  let sql = `SELECT ${CASE_COLS} FROM atlas.case_file WHERE ${where(f, params)}`;
  if (f.cursor) sql += ` AND (updated_at, id) < ($${params.push(f.cursor.updatedAt)}::timestamptz, $${params.push(f.cursor.id)})`;
  sql += ` ORDER BY updated_at DESC, id DESC LIMIT $${params.push(f.limit + 1)}`;
  const rows = (await db.query<CaseRow>(sql, params)).rows.map(toCase);
  const more = rows.length > f.limit;
  const items = more ? rows.slice(0, f.limit) : rows;
  const last = items.at(-1);
  return { items, total, next: more && last ? { updatedAt: last.updatedAt, id: last.id } : null };
}

export async function summary(db: Db, viewer: string): Promise<Record<string, number>> {
  const r = await db.query<Record<string, string>>(
    `SELECT
       count(*) FILTER (WHERE status <> 'draft' OR created_by = $1) AS all,
       count(*) FILTER (WHERE status IN ('submitted', 'in_review', 'info_requested')) AS open,
       count(*) FILTER (WHERE created_by = $1) AS mine,
       count(*) FILTER (WHERE assignee_id = $1 AND status IN ('submitted', 'in_review', 'info_requested')) AS assigned,
       count(*) FILTER (WHERE status IN ('submitted', 'in_review', 'info_requested') AND due_at < now()) AS overdue,
       count(*) FILTER (WHERE status = 'draft' AND created_by = $1) AS drafts
     FROM atlas.case_file WHERE workspace_id = current_setting('app.workspace_id')::uuid`,
    [viewer],
  );
  return Object.fromEntries(Object.entries(r.rows[0] ?? {}).map(([k, v]) => [k, Number(v)]));
}

export async function nextCaseId(db: Db, ws: string): Promise<string> {
  const r = await db.query<{ value: number }>("UPDATE atlas.counter SET value = value + 1 WHERE workspace_id = $1 AND name = 'case' RETURNING value", [ws]);
  return `EXP-${String(r.rows[0]!.value).padStart(5, "0")}`;
}

export async function insertCase(db: Db, ws: string, c: CaseRecord): Promise<void> {
  await db.query(
    `INSERT INTO atlas.case_file (workspace_id, ${CASE_COLS}) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
    [ws, c.id, c.title, c.categoryId, c.status, c.priority, c.createdBy, c.assigneeId, c.createdAt, c.updatedAt, c.submittedAt, c.resolvedAt, c.dueAt, JSON.stringify(c.data), c.amount, c.version],
  );
}

/** Escritura con concurrencia optimista: sólo actualiza si la versión no cambió. */
export async function updateCase(db: Db, ws: string, c: CaseRecord, expectedVersion: number): Promise<boolean> {
  const r = await db.query(
    `UPDATE atlas.case_file SET title = $3, status = $4, priority = $5, assignee_id = $6, updated_at = $7, submitted_at = $8, resolved_at = $9, due_at = $10, data = $11, amount = $12, version = $13
     WHERE workspace_id = $1 AND id = $2 AND version = $14`,
    [ws, c.id, c.title, c.status, c.priority, c.assigneeId, c.updatedAt, c.submittedAt, c.resolvedAt, c.dueAt, JSON.stringify(c.data), c.amount, c.version, expectedVersion],
  );
  return r.rowCount === 1;
}

export async function getActivity(db: Db, ws: string, caseId: string): Promise<Activity[]> {
  const r = await db.query<{ id: string; case_id: string; at: Date; actor_id: string; kind: Activity["kind"]; from_status: Activity["from"]; to_status: Activity["to"]; message: string | null }>(
    "SELECT id, case_id, at, actor_id, kind, from_status, to_status, message FROM atlas.case_activity WHERE workspace_id = $1 AND case_id = $2 ORDER BY at, id",
    [ws, caseId],
  );
  return r.rows.map((a) => ({ id: String(a.id), caseId: a.case_id, at: a.at.toISOString(), actorId: a.actor_id, kind: a.kind, from: a.from_status, to: a.to_status, message: a.message }));
}

export async function addActivity(db: Db, ws: string, a: Omit<Activity, "id">): Promise<void> {
  await db.query("INSERT INTO atlas.case_activity (workspace_id, case_id, at, actor_id, kind, from_status, to_status, message) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)", [
    ws,
    a.caseId,
    a.at,
    a.actorId,
    a.kind,
    a.from ?? null,
    a.to ?? null,
    a.message ?? null,
  ]);
}

export async function audit(db: Db, ws: string, actorId: string, action: string, target: string, detail: Record<string, unknown>, correlationId: string): Promise<void> {
  await db.query("INSERT INTO atlas.audit_log (workspace_id, actor_id, action, target, detail, correlation_id) VALUES ($1, $2, $3, $4, $5, $6)", [ws, actorId, action, target, JSON.stringify(detail), correlationId]);
}

export async function listAudit(db: Db, ws: string, cursor: { at: string; id: string } | undefined, limit: number) {
  const params: unknown[] = [ws];
  let sql = "SELECT id, at, actor_id, action, target, detail, correlation_id FROM atlas.audit_log WHERE workspace_id = $1";
  if (cursor) sql += ` AND (at, id) < ($${params.push(cursor.at)}::timestamptz, $${params.push(cursor.id)}::bigint)`;
  sql += ` ORDER BY at DESC, id DESC LIMIT $${params.push(limit + 1)}`;
  const rows = (await db.query<{ id: string; at: Date; actor_id: string; action: string; target: string; detail: Record<string, unknown>; correlation_id: string | null }>(sql, params)).rows;
  const more = rows.length > limit;
  const items = (more ? rows.slice(0, limit) : rows).map((r) => ({ id: String(r.id), at: r.at.toISOString(), actorId: r.actor_id, action: r.action, target: r.target, detail: r.detail, correlationId: r.correlation_id }));
  const last = items.at(-1);
  return { items, next: more && last ? { at: last.at, id: last.id } : null };
}

/**
 * Copia el espacio plantilla al espacio actual. Corre como rol de aplicación: RLS deja leer la
 * plantilla (app.clone_from) y sólo escribir en el espacio propio. Las fechas se desplazan para
 * que la semilla parezca reciente.
 */
export async function cloneTemplate(db: Db, ws: string, template: string, seededAt: Date): Promise<void> {
  await db.query("SELECT set_config('app.clone_from', $1, true)", [template]);
  const shift = "(now() - $3::timestamptz)";
  await db.query("INSERT INTO atlas.app_user (workspace_id, id, name, email, role, team, active) SELECT $1, id, name, email, role, team, active FROM atlas.app_user WHERE workspace_id = $2", [ws, template]);
  await db.query("INSERT INTO atlas.role_permission (workspace_id, role, permissions) SELECT $1, role, permissions FROM atlas.role_permission WHERE workspace_id = $2", [ws, template]);
  await db.query("INSERT INTO atlas.category (workspace_id, id, name, description, sla_hours, active) SELECT $1, id, name, description, sla_hours, active FROM atlas.category WHERE workspace_id = $2", [ws, template]);
  await db.query("INSERT INTO atlas.counter (workspace_id, name, value) SELECT $1, name, value FROM atlas.counter WHERE workspace_id = $2", [ws, template]);
  await db.query(
    `INSERT INTO atlas.case_file (workspace_id, ${CASE_COLS})
     SELECT $1, id, title, category_id, status, priority, created_by, assignee_id, created_at + ${shift}, updated_at + ${shift}, submitted_at + ${shift}, resolved_at + ${shift}, due_at + ${shift}, data, amount, version
     FROM atlas.case_file WHERE workspace_id = $2`,
    [ws, template, seededAt],
  );
  await db.query(
    `INSERT INTO atlas.case_activity (workspace_id, case_id, at, actor_id, kind, from_status, to_status, message)
     SELECT $1, case_id, at + ${shift}, actor_id, kind, from_status, to_status, message FROM atlas.case_activity WHERE workspace_id = $2 ORDER BY id`,
    [ws, template, seededAt],
  );
  await db.query("SELECT set_config('app.clone_from', '', true)");
}

/** Vacía el espacio actual (RLS impide tocar otros) antes de volver a copiar la plantilla. */
export async function wipeWorkspace(db: Db, ws: string): Promise<void> {
  for (const t of ["case_activity", "case_file", "counter", "category", "role_permission", "audit_log", "app_user"]) {
    await db.query(`DELETE FROM atlas.${t} WHERE workspace_id = $1`, [ws]);
  }
}
