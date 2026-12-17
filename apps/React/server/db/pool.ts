import { attachDatabasePool } from "@vercel/functions";
import pg from "pg";
import { env, isVercel } from "../env.js";

let pool: pg.Pool | undefined;
let roleCheck: Promise<void> | undefined;

export function getPool(): pg.Pool {
  if (!pool) {
    pool = new pg.Pool({ connectionString: env.databaseUrl, max: 5, idleTimeoutMillis: 5_000, connectionTimeoutMillis: 10_000 });
    // En Fluid compute las instancias se suspenden: el pool cierra antes las conexiones ociosas.
    if (isVercel) attachDatabasePool(pool);
  }
  return pool;
}

export async function closePool(): Promise<void> {
  await pool?.end();
  pool = undefined;
  roleCheck = undefined;
}

export class MisconfiguredRoleError extends Error {}

/**
 * Defensa en profundidad: la aplicación se niega a operar si su rol podría saltarse RLS
 * (superusuario, BYPASSRLS o propietario de tablas de la plataforma o del producto).
 */
function assertRuntimeRole(client: pg.PoolClient): Promise<void> {
  roleCheck ??= client
    .query<{ unsafe: boolean }>(
      `SELECT r.rolsuper OR r.rolbypassrls OR EXISTS (
         SELECT 1 FROM pg_tables t WHERE t.schemaname IN ('atlas', 'platform') AND t.tableowner = current_user
       ) AS unsafe
       FROM pg_roles r WHERE r.rolname = current_user`,
    )
    .then((r) => {
      if (r.rows[0]?.unsafe !== false) throw new MisconfiguredRoleError("El rol de DATABASE_URL puede saltarse RLS; usa el rol de aplicación.");
    })
    .catch((e: unknown) => {
      roleCheck = undefined;
      throw e;
    });
  return roleCheck;
}

export type Db = pg.PoolClient;

/**
 * Transacción con el espacio fijado. `app.workspace_id` es local a la transacción: al terminar
 * no queda en la conexión que vuelve al pool. Las políticas RLS lo leen.
 */
export async function tx<T>(scope: { workspaceId?: string; cloneFrom?: string }, fn: (db: Db) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await assertRuntimeRole(client);
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.workspace_id', $1, true), set_config('app.clone_from', $2, true)", [scope.workspaceId ?? "", scope.cloneFrom ?? ""]);
    const out = await fn(client);
    await client.query("COMMIT");
    return out;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw e;
  } finally {
    client.release();
  }
}
