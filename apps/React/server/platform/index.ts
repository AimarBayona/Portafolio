/* Capa de plataforma, común a los productos: rate limiting, espacios y sesiones. Sólo llama a
   funciones SECURITY DEFINER; el rol de aplicación no puede leer ni escribir sus tablas. */
import { tx, type Db } from "../db/pool.js";
import { tooMany, unavailable } from "../http/problem.js";
import { pseudonym } from "../http/security.js";

export type Limit = { scope: string; window: string; max: number; retryAfter: number };

export const LIMITS = {
  /** Altas de espacio por IP: cada una copia la semilla completa. */
  workspace: { scope: "workspace", window: "1 hour", max: 10, retryAfter: 3600 },
  /** Inicios de sesión (incluido el cambio de persona) por IP. */
  session: { scope: "session", window: "10 minutes", max: 40, retryAfter: 600 },
  /** Peticiones de API por IP. */
  request: { scope: "request", window: "1 minute", max: 300, retryAfter: 60 },
  /** Escrituras por sesión. */
  write: { scope: "write", window: "1 minute", max: 60, retryAfter: 60 },
} satisfies Record<string, Limit>;

/** Un único INSERT … ON CONFLICT … RETURNING: atómico aunque lleguen peticiones simultáneas. */
export async function rateLimit(limit: Limit, key: string): Promise<void> {
  const ok = await tx({}, async (db) => {
    const r = await db.query<{ ok: boolean }>("SELECT platform.rate_hit($1, $2, $3::interval, $4) AS ok", [pseudonym(key), limit.scope, limit.window, limit.max]);
    return r.rows[0]?.ok === true;
  });
  if (!ok) throw tooMany(limit.retryAfter);
}

export async function createWorkspace(product: "atlas" | "pulse"): Promise<string> {
  try {
    return await tx({}, async (db) => (await db.query<{ id: string }>("SELECT platform.create_workspace($1) AS id", [product])).rows[0]!.id);
  } catch (e) {
    if (pgCode(e) === "P0001") throw unavailable("La demostración alcanzó su capacidad. Vuelve a intentarlo más tarde.");
    throw e;
  }
}

export type SessionRow = { workspaceId: string; userId: string; expiresAt: Date; workspaceExpiresAt: Date };

export async function resolveSession(tokenHash: Buffer): Promise<SessionRow | null> {
  return tx({}, async (db) => {
    const r = await db.query<{ workspace_id: string; user_id: string; expires_at: Date; workspace_expires_at: Date }>("SELECT * FROM platform.resolve_session($1)", [tokenHash]);
    const row = r.rows[0];
    return row ? { workspaceId: row.workspace_id, userId: row.user_id, expiresAt: row.expires_at, workspaceExpiresAt: row.workspace_expires_at } : null;
  });
}

export async function createSession(db: Db, workspaceId: string, userId: string, tokenHash: Buffer): Promise<Date> {
  return (await db.query<{ exp: Date }>("SELECT platform.create_session($1, $2, $3) AS exp", [workspaceId, userId, tokenHash])).rows[0]!.exp;
}

export async function revokeSession(tokenHash: Buffer): Promise<void> {
  await tx({}, (db) => db.query("SELECT platform.revoke_session($1)", [tokenHash]));
}

export async function usageOf(db: Db, workspaceId: string) {
  const r = await db.query<{ bytes: string; rows: number; quota: string }>("SELECT * FROM platform.workspace_usage_of($1)", [workspaceId]);
  const row = r.rows[0];
  return { bytes: Number(row?.bytes ?? 0), rows: row?.rows ?? 0, quota: Number(row?.quota ?? 0) };
}

export async function purgeExpired(batch: number): Promise<number> {
  return tx({}, async (db) => (await db.query<{ n: number }>("SELECT platform.purge_expired($1) AS n", [batch])).rows[0]!.n);
}

export function pgCode(e: unknown): string | undefined {
  return typeof e === "object" && e !== null && "code" in e && typeof (e as { code: unknown }).code === "string" ? (e as { code: string }).code : undefined;
}
