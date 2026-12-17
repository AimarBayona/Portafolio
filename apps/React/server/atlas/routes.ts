/* Casos de uso de ATLAS sobre HTTP. El espacio y el usuario salen siempre de la sesión; nunca de
   la petición. Cada regla de negocio se comprueba aquí aunque la interfaz también la aplique. */
import type { z } from "zod";
import {
  AssignSchema,
  CaseCreateSchema,
  CaseListQuerySchema,
  CasePatchSchema,
  CommentSchema,
  SessionStartSchema,
  TransitionSchema,
  type CaseDetail,
  type CaseItem,
  type Meta,
  type Persona,
  type SessionInfo,
} from "../../src/domain/contracts.js";
import { computeAmount, FORMS, pruneHidden, validateForm } from "../../src/domain/forms.js";
import { can, canEditData, canView, type RolePermissions } from "../../src/domain/permissions.js";
import type { CaseRecord, FormValues, Permission, RepeatValue, User } from "../../src/domain/types.js";
import { applyTransition, blockReason, isOverdue, TRANSITIONS, WorkflowError } from "../../src/domain/workflow.js";
import { tx, type Db } from "../db/pool.js";
import { badRequest, conflict, forbidden, HttpError, json, noContent, notFound, preconditionFailed, preconditionRequired, readJson, unauthorized, unprocessable } from "../http/problem.js";
import { clearSessionCookie, clientIp, hashToken, newToken, readCookie, SESSION_COOKIE, sessionCookie } from "../http/security.js";
import { createSession, createWorkspace, LIMITS, rateLimit, resolveSession, revokeSession, usageOf } from "../platform/index.js";
import { PERSONA_IDS, USERS } from "../seed/generate.js";
import * as repo from "./repo.js";

export type Ctx = { req: Request; url: URL; params: Record<string, string>; correlationId: string };

type Actor = { ws: string; user: User; perms: RolePermissions; permissions: Permission[]; tokenHash: Buffer; expiresAt: Date; workspaceExpiresAt: Date };

async function parse<S extends z.ZodType>(schema: S, req: Request): Promise<z.infer<S>> {
  const r = schema.safeParse(await readJson(req));
  if (!r.success) throw badRequest("El cuerpo no cumple el contrato.", { issues: r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });
  return r.data;
}

/** Sesión → espacio, usuario y permisos vigentes. */
async function authenticate(ctx: Ctx): Promise<Actor> {
  const token = readCookie(ctx.req, SESSION_COOKIE);
  if (!token || token.length > 100) throw unauthorized();
  const tokenHash = hashToken(token);
  const s = await resolveSession(tokenHash);
  if (!s) throw unauthorized();
  return tx({ workspaceId: s.workspaceId }, async (db) => {
    const user = await repo.getUser(db, s.workspaceId, s.userId);
    if (!user || !user.active) throw unauthorized();
    const perms = await repo.getRolePermissions(db, s.workspaceId);
    return { ws: s.workspaceId, user, perms, permissions: perms[user.role], tokenHash, expiresAt: s.expiresAt, workspaceExpiresAt: s.workspaceExpiresAt };
  });
}

function require(a: Actor, p: Permission) {
  if (!can(a.user, p, a.perms)) throw forbidden();
}

function ifMatch(req: Request): number {
  const h = req.headers.get("if-match");
  if (!h) throw preconditionRequired();
  const n = Number(h.replace(/^W\//, "").replace(/"/g, ""));
  if (!Number.isInteger(n) || n < 1) throw badRequest("If-Match no válido.");
  return n;
}

const etag = (c: CaseRecord) => `"${c.version}"`;
const item = (c: CaseRecord, now = new Date()): CaseItem => ({ ...c, overdue: isOverdue(c, now) });
const encodeCursor = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
function decodeCursor<T>(raw: string | undefined, check: (v: unknown) => v is T): T | undefined {
  if (!raw) return undefined;
  try {
    const v: unknown = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (check(v)) return v;
  } catch {
    /* cae al error de abajo */
  }
  throw badRequest("Cursor no válido.");
}
const isStrPair = (a: string, b: string) => (v: unknown): v is Record<string, string> => typeof v === "object" && v !== null && typeof (v as Record<string, unknown>)[a] === "string" && typeof (v as Record<string, unknown>)[b] === "string";

/* ---------- Validación de datos de formulario ---------- */

const isEmpty = (v: unknown) => v === undefined || v === null || v === "" || v === false;

function valueAt(values: FormValues, path: string): unknown {
  const [a, i, k] = path.split(".");
  if (i === undefined) return values[a!];
  return ((values[a!] as RepeatValue | undefined) ?? [])[Number(i)]?.[k!];
}

/** Borrador: sólo se validan los valores presentes. Envío: validación completa. */
function checkData(categoryId: string, raw: FormValues, complete: boolean): { data: FormValues; amount: number | null } {
  const def = FORMS[categoryId];
  if (!def) throw unprocessable("Categoría sin formulario.");
  const data = pruneHidden(def, raw);
  const all = validateForm(def, data);
  const errors = complete ? all : Object.fromEntries(Object.entries(all).filter(([p]) => !isEmpty(valueAt(data, p))));
  if (Object.keys(errors).length) throw unprocessable(complete ? "Completa los campos obligatorios antes de enviar." : "Hay campos con valores no válidos.", errors);
  return { data, amount: computeAmount(def, data) };
}

/* ---------- Sesión ---------- */

export const personas = (): Response => json({ personas: USERS.filter((u) => (PERSONA_IDS as readonly string[]).includes(u.id)).map(({ id, name, role, team }): Persona => ({ id, name, role, team })) });

export async function getSession(ctx: Ctx): Promise<Response> {
  try {
    const a = await authenticate(ctx);
    const info: SessionInfo = { user: a.user, permissions: a.permissions, workspace: { id: a.ws.slice(0, 8), expiresAt: a.workspaceExpiresAt.toISOString() }, expiresAt: a.expiresAt.toISOString() };
    return json({ session: info });
  } catch (e) {
    if (e instanceof HttpError && e.status === 401) return json({ session: null });
    throw e;
  }
}

/**
 * Entrar como una persona. Sin sesión (o con newWorkspace) se crea un espacio aislado con su
 * copia de la semilla; con sesión, se cambia de persona dentro del mismo espacio. Los roles son
 * actores simulados de la demostración, no autenticación real.
 */
export async function startSession(ctx: Ctx): Promise<Response> {
  const body = await parse(SessionStartSchema, ctx.req);
  if (!(PERSONA_IDS as readonly string[]).includes(body.userId)) throw badRequest("Persona no disponible.");
  const ip = clientIp(ctx.req);
  await rateLimit(LIMITS.session, ip);

  let ws: string | null = null;
  const oldToken = readCookie(ctx.req, SESSION_COOKIE);
  const oldHash = oldToken && oldToken.length <= 100 ? hashToken(oldToken) : null;
  if (oldHash && !body.newWorkspace) ws = (await resolveSession(oldHash))?.workspaceId ?? null;

  if (!ws) {
    await rateLimit(LIMITS.workspace, ip);
    ws = await createWorkspace("atlas");
    const target = ws;
    await tx({ workspaceId: target }, async (db) => {
      const t = (await db.query<{ id: string; seeded_at: Date }>("SELECT * FROM platform.template_of('atlas')")).rows[0];
      if (!t) throw new HttpError(503, "Demostración no preparada", "Faltan los datos de plantilla. Ejecuta las migraciones.");
      await repo.cloneTemplate(db, target, t.id, t.seeded_at);
      await db.query("SELECT platform.mark_seeded($1)", [target]);
    });
  }
  if (oldHash) await revokeSession(oldHash);

  const token = newToken();
  const workspace = ws;
  const expires = await tx({ workspaceId: workspace }, async (db) => {
    const user = await repo.getUser(db, workspace, body.userId);
    if (!user?.active) throw badRequest("Persona no disponible.");
    const exp = await createSession(db, workspace, user.id, hashToken(token));
    await repo.audit(db, workspace, user.id, "session.start", user.id, { role: user.role }, ctx.correlationId);
    return exp;
  });
  return json({ ok: true }, { status: 201, headers: { "Set-Cookie": sessionCookie(token, expires) } });
}

export async function endSession(ctx: Ctx): Promise<Response> {
  const token = readCookie(ctx.req, SESSION_COOKIE);
  if (token && token.length <= 100) await revokeSession(hashToken(token));
  return noContent({ "Set-Cookie": clearSessionCookie() });
}

/* ---------- Catálogos ---------- */

export async function getMeta(ctx: Ctx): Promise<Response> {
  const a = await authenticate(ctx);
  const meta = await tx({ workspaceId: a.ws }, async (db): Promise<Meta> => ({ categories: await repo.getCategories(db, a.ws), forms: FORMS, users: await repo.getUsers(db, a.ws), rolePermissions: a.perms }));
  return json(meta);
}

export async function getUsage(ctx: Ctx): Promise<Response> {
  const a = await authenticate(ctx);
  return json(await tx({ workspaceId: a.ws }, (db) => usageOf(db, a.ws)));
}

/* ---------- Expedientes ---------- */

export async function listCases(ctx: Ctx): Promise<Response> {
  const a = await authenticate(ctx);
  require(a, "case.read");
  const q = CaseListQuerySchema.safeParse(Object.fromEntries([...ctx.url.searchParams].filter(([k]) => k !== "__path")));
  if (!q.success) throw badRequest("Parámetros de búsqueda no válidos.");
  const cursor = decodeCursor(q.data.cursor, isStrPair("updatedAt", "id")) as { updatedAt: string; id: string } | undefined;
  const page = await tx({ workspaceId: a.ws }, (db) => repo.listCases(db, { viewer: a.user.id, view: q.data.view, status: q.data.status, category: q.data.category, q: q.data.q || undefined, cursor, limit: q.data.limit }));
  const now = new Date();
  return json({ items: page.items.map((c) => item(c, now)), total: page.total, nextCursor: page.next ? encodeCursor(page.next) : null });
}

export async function caseSummary(ctx: Ctx): Promise<Response> {
  const a = await authenticate(ctx);
  require(a, "case.read");
  return json(await tx({ workspaceId: a.ws }, (db) => repo.summary(db, a.user.id)));
}

async function detail(db: Db, a: Actor, c: CaseRecord): Promise<CaseDetail> {
  const users = await repo.getUsers(db, a.ws);
  const assignable = c.status === "submitted" || c.status === "in_review" || c.status === "info_requested";
  return {
    case: item(c),
    activity: await repo.getActivity(db, a.ws, c.id),
    transitions: TRANSITIONS.filter((t) => t.from.includes(c.status)).map((t) => ({ id: t.id, label: t.label, tone: t.tone, requiresComment: Boolean(t.requiresComment), blocked: blockReason(t, c, a.user, a.perms) })),
    canEdit: canEditData(a.user, c, a.perms),
    canAssign: can(a.user, "case.assign", a.perms) && assignable,
    canComment: can(a.user, "case.transition", a.perms) || (c.createdBy === a.user.id && can(a.user, "case.edit", a.perms)),
    assignees: users.filter((u) => u.active && u.role !== "viewer" && u.id !== c.createdBy).map(({ id, name, team }) => ({ id, name, team })),
  };
}

async function visibleCase(db: Db, a: Actor, id: string, forUpdate = false): Promise<CaseRecord> {
  if (!/^EXP-\d{5}$/.test(id)) throw notFound();
  const c = await repo.getCase(db, a.ws, id, forUpdate);
  // Un borrador ajeno se trata como inexistente: no se revela que existe.
  if (!c || !canView(a.user, c, a.perms)) throw notFound();
  return c;
}

export async function getCaseDetail(ctx: Ctx): Promise<Response> {
  const a = await authenticate(ctx);
  const d = await tx({ workspaceId: a.ws }, async (db) => detail(db, a, await visibleCase(db, a, ctx.params["id"]!)));
  return json(d, { headers: { ETag: etag(d.case) } });
}

export async function createCase(ctx: Ctx): Promise<Response> {
  const a = await authenticate(ctx);
  require(a, "case.create");
  await rateLimit(LIMITS.write, a.tokenHash.toString("hex"));
  const body = await parse(CaseCreateSchema, ctx.req);
  const d = await tx({ workspaceId: a.ws }, async (db) => {
    const category = (await repo.getCategories(db, a.ws)).find((c) => c.id === body.categoryId && c.active);
    if (!category) throw unprocessable("Categoría no disponible.", { categoryId: "Elige una categoría activa." });
    const { data, amount } = checkData(category.id, body.data, false);
    const at = new Date().toISOString();
    const c: CaseRecord = { id: await repo.nextCaseId(db, a.ws), title: body.title, categoryId: category.id, status: "draft", priority: body.priority, createdBy: a.user.id, assigneeId: null, createdAt: at, updatedAt: at, submittedAt: null, resolvedAt: null, dueAt: null, data, amount, version: 1 };
    await repo.insertCase(db, a.ws, c);
    await repo.addActivity(db, a.ws, { caseId: c.id, at, actorId: a.user.id, kind: "created" });
    await repo.audit(db, a.ws, a.user.id, "case.create", c.id, { categoryId: c.categoryId }, ctx.correlationId);
    return detail(db, a, c);
  });
  return json(d, { status: 201, headers: { ETag: etag(d.case), Location: `/api/atlas/cases/${d.case.id}` } });
}

export async function patchCase(ctx: Ctx): Promise<Response> {
  const a = await authenticate(ctx);
  await rateLimit(LIMITS.write, a.tokenHash.toString("hex"));
  const expected = ifMatch(ctx.req);
  const body = await parse(CasePatchSchema, ctx.req);
  const d = await tx({ workspaceId: a.ws }, async (db) => {
    const c = await visibleCase(db, a, ctx.params["id"]!, true);
    if (c.version !== expected) throw preconditionFailed();
    if (!canEditData(a.user, c, a.perms)) throw forbidden("Sólo quien creó el expediente puede editarlo, y sólo en borrador o cuando se le pide información.");
    const next: CaseRecord = { ...c, title: body.title ?? c.title, priority: body.priority ?? c.priority, updatedAt: new Date().toISOString(), version: c.version + 1 };
    if (body.data) Object.assign(next, checkData(c.categoryId, body.data, false));
    if (!(await repo.updateCase(db, a.ws, next, expected))) throw preconditionFailed();
    await repo.addActivity(db, a.ws, { caseId: c.id, at: next.updatedAt, actorId: a.user.id, kind: "updated" });
    await repo.audit(db, a.ws, a.user.id, "case.update", c.id, { fields: Object.keys(body) }, ctx.correlationId);
    return detail(db, a, next);
  });
  return json(d, { headers: { ETag: etag(d.case) } });
}

export async function transitionCase(ctx: Ctx): Promise<Response> {
  const a = await authenticate(ctx);
  await rateLimit(LIMITS.write, a.tokenHash.toString("hex"));
  const expected = ifMatch(ctx.req);
  const body = await parse(TransitionSchema, ctx.req);
  const d = await tx({ workspaceId: a.ws }, async (db) => {
    const c = await visibleCase(db, a, ctx.params["id"]!, true);
    if (c.version !== expected) throw preconditionFailed();
    // Enviar exige el formulario completo y válido.
    if (body.transition === "submit" || body.transition === "resume") checkData(c.categoryId, c.data, true);
    const category = (await repo.getCategories(db, a.ws)).find((x) => x.id === c.categoryId);
    let next: CaseRecord;
    try {
      next = applyTransition(c, body.transition, a.user, a.perms, body.comment, new Date(), category?.slaHours ?? 48);
    } catch (e) {
      if (e instanceof WorkflowError) {
        const t = TRANSITIONS.find((x) => x.id === body.transition)!;
        const reason = blockReason(t, c, a.user, a.perms);
        if (!reason) throw unprocessable(e.message, { comment: e.message });
        throw reason === "No aplica en el estado actual." ? conflict(e.message) : forbidden(e.message);
      }
      throw e;
    }
    if (!(await repo.updateCase(db, a.ws, next, expected))) throw preconditionFailed();
    if (next.assigneeId !== c.assigneeId) await repo.addActivity(db, a.ws, { caseId: c.id, at: next.updatedAt, actorId: a.user.id, kind: "assigned", message: next.assigneeId });
    await repo.addActivity(db, a.ws, { caseId: c.id, at: next.updatedAt, actorId: a.user.id, kind: "transition", from: c.status, to: next.status, message: body.comment.trim() || null });
    await repo.audit(db, a.ws, a.user.id, `case.${body.transition}`, c.id, { from: c.status, to: next.status }, ctx.correlationId);
    return detail(db, a, next);
  });
  return json(d, { headers: { ETag: etag(d.case) } });
}

export async function assignCase(ctx: Ctx): Promise<Response> {
  const a = await authenticate(ctx);
  require(a, "case.assign");
  await rateLimit(LIMITS.write, a.tokenHash.toString("hex"));
  const expected = ifMatch(ctx.req);
  const body = await parse(AssignSchema, ctx.req);
  const d = await tx({ workspaceId: a.ws }, async (db) => {
    const c = await visibleCase(db, a, ctx.params["id"]!, true);
    if (c.version !== expected) throw preconditionFailed();
    if (!["submitted", "in_review", "info_requested"].includes(c.status)) throw conflict("Sólo se asignan expedientes abiertos.");
    if (body.assigneeId) {
      const u = await repo.getUser(db, a.ws, body.assigneeId);
      if (!u || !u.active || u.role === "viewer") throw unprocessable("La persona no puede recibir expedientes.", { assigneeId: "Elige un operador o administrador activo." });
      if (u.id === c.createdBy) throw unprocessable("Segregación de funciones: quien creó el expediente no puede revisarlo.", { assigneeId: "Elige a otra persona." });
    }
    const next: CaseRecord = { ...c, assigneeId: body.assigneeId, updatedAt: new Date().toISOString(), version: c.version + 1 };
    if (!(await repo.updateCase(db, a.ws, next, expected))) throw preconditionFailed();
    await repo.addActivity(db, a.ws, { caseId: c.id, at: next.updatedAt, actorId: a.user.id, kind: "assigned", message: body.assigneeId });
    await repo.audit(db, a.ws, a.user.id, "case.assign", c.id, { from: c.assigneeId, to: body.assigneeId }, ctx.correlationId);
    return detail(db, a, next);
  });
  return json(d, { headers: { ETag: etag(d.case) } });
}

export async function commentCase(ctx: Ctx): Promise<Response> {
  const a = await authenticate(ctx);
  await rateLimit(LIMITS.write, a.tokenHash.toString("hex"));
  const body = await parse(CommentSchema, ctx.req);
  const d = await tx({ workspaceId: a.ws }, async (db) => {
    const c = await visibleCase(db, a, ctx.params["id"]!);
    const allowed = can(a.user, "case.transition", a.perms) || (c.createdBy === a.user.id && can(a.user, "case.edit", a.perms));
    if (!allowed) throw forbidden();
    await repo.addActivity(db, a.ws, { caseId: c.id, at: new Date().toISOString(), actorId: a.user.id, kind: "comment", message: body.message });
    await repo.audit(db, a.ws, a.user.id, "case.comment", c.id, {}, ctx.correlationId);
    return detail(db, a, c);
  });
  return json(d, { status: 201, headers: { ETag: etag(d.case) } });
}

/* ---------- Validación asíncrona ---------- */

/** ¿Ya hay un proveedor con ese NIT en el espacio? Lo usa el formulario mientras se escribe. */
export async function checkSupplierTaxId(ctx: Ctx): Promise<Response> {
  const a = await authenticate(ctx);
  require(a, "case.create");
  const value = ctx.url.searchParams.get("value")?.trim() ?? "";
  if (!/^\d{9,10}$/.test(value)) return json({ available: false, message: "El NIT tiene 9 o 10 dígitos." });
  const taken = await tx({ workspaceId: a.ws }, async (db) => {
    const r = await db.query("SELECT 1 FROM atlas.case_file WHERE workspace_id = $1 AND category_id = 'proveedor' AND status <> 'rejected' AND data->>'nit' = $2 LIMIT 1", [a.ws, value]);
    return Boolean(r.rowCount);
  });
  return json({ available: !taken, message: taken ? "Ya existe un proveedor con este NIT." : null });
}

/* ---------- Auditoría y espacio ---------- */

export async function getAudit(ctx: Ctx): Promise<Response> {
  const a = await authenticate(ctx);
  require(a, "audit.read");
  const cursor = decodeCursor(ctx.url.searchParams.get("cursor") ?? undefined, isStrPair("at", "id")) as { at: string; id: string } | undefined;
  const page = await tx({ workspaceId: a.ws }, (db) => repo.listAudit(db, a.ws, cursor, 50));
  return json({ items: page.items, nextCursor: page.next ? encodeCursor(page.next) : null });
}

export async function resetWorkspace(ctx: Ctx): Promise<Response> {
  const a = await authenticate(ctx);
  require(a, "workspace.reset");
  await rateLimit(LIMITS.workspace, clientIp(ctx.req));
  await tx({ workspaceId: a.ws }, async (db) => {
    const t = (await db.query<{ id: string; seeded_at: Date }>("SELECT * FROM platform.template_of('atlas')")).rows[0];
    if (!t) throw new HttpError(503, "Demostración no preparada", "Faltan los datos de plantilla.");
    await repo.wipeWorkspace(db, a.ws);
    await repo.cloneTemplate(db, a.ws, t.id, t.seeded_at);
    await repo.audit(db, a.ws, a.user.id, "workspace.reset", a.ws.slice(0, 8), {}, ctx.correlationId);
  });
  return noContent();
}
