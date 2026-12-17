/*
 * Migraciones y plantilla de datos. Se ejecutan a mano o desde una tarea explícita, nunca en el
 * build de Vercel: los previews y producción comparten base de datos y un build no debe alterar
 * el esquema. Un bloqueo consultivo de sesión impide dos ejecuciones simultáneas, cada archivo se
 * aplica en su propia transacción y su suma de control queda registrada (un archivo ya aplicado
 * no se puede editar). Las migraciones deben ser compatibles hacia atrás (expandir y contraer).
 *
 *   DATABASE_URL_MIGRATIONS=postgres://propietario@… pnpm --filter @portfolio/react db:migrate
 */
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { DEFAULT_ROLE_PERMISSIONS } from "../../src/domain/permissions.js";
import { env } from "../env.js";
import { generateSeed, SEED_VERSION } from "../seed/generate.js";

const LOCK_KEY = 72_401_903; // Constante arbitraria compartida por todas las ejecuciones.
const DIR = join(fileURLToPath(new URL(".", import.meta.url)), "migrations");

export async function migrate(log: (m: string) => void = console.log): Promise<void> {
  const client = new pg.Client({ connectionString: env.migrationsUrl });
  await client.connect();
  try {
    const locked = await client.query<{ ok: boolean }>("SELECT pg_try_advisory_lock($1) AS ok", [LOCK_KEY]);
    if (!locked.rows[0]?.ok) throw new Error("Otra ejecución de migraciones está en curso.");
    await client.query(`CREATE TABLE IF NOT EXISTS public.atlas_schema_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`);
    const applied = new Map((await client.query<{ name: string; checksum: string }>("SELECT name, checksum FROM public.atlas_schema_migrations")).rows.map((r) => [r.name, r.checksum]));
    const files = (await readdir(DIR)).filter((f) => /^\d{4}_.+\.sql$/.test(f)).sort();
    for (const file of files) {
      const sql = await readFile(join(DIR, file), "utf8");
      const sum = createHash("sha256").update(sql.replace(/\r\n/g, "\n")).digest("hex");
      const prev = applied.get(file);
      if (prev) {
        if (prev !== sum) throw new Error(`${file} cambió después de aplicarse. Crea una migración nueva.`);
        continue;
      }
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO public.atlas_schema_migrations (name, checksum) VALUES ($1, $2)", [file, sum]);
        await client.query("COMMIT");
        log(`aplicada ${file}`);
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      }
    }
    await grantAppRole(client, log);
    await ensureTemplate(client, log);
  } finally {
    await client.query("SELECT pg_advisory_unlock($1)", [LOCK_KEY]).catch(() => undefined);
    await client.end();
  }
}

/** El rol con el que se conectan las funciones hereda los permisos de atlas_runtime. */
async function grantAppRole(client: pg.Client, log: (m: string) => void) {
  const role = process.env["ATLAS_APP_ROLE"]?.trim() || "atlas_app";
  const exists = await client.query("SELECT 1 FROM pg_roles WHERE rolname = $1", [role]);
  if (exists.rowCount) {
    await client.query(`GRANT atlas_runtime TO ${pg.escapeIdentifier(role)}`);
  } else {
    log(`aviso: el rol ${role} no existe; créalo con LOGIN y concédele atlas_runtime.`);
  }
}

/** Crea (o renueva si cambió la versión) el espacio plantilla que se copia a cada visitante. */
async function ensureTemplate(client: pg.Client, log: (m: string) => void) {
  const current = await client.query<{ seed_version: string | null }>("SELECT seed_version FROM platform.workspace WHERE product = 'atlas' AND is_template");
  if (current.rows[0]?.seed_version === SEED_VERSION) return;
  const now = new Date();
  const seed = generateSeed(now);
  await client.query("BEGIN");
  try {
    await client.query("DELETE FROM platform.workspace WHERE product = 'atlas' AND is_template");
    const ws = (await client.query<{ id: string }>("INSERT INTO platform.workspace (id, product, is_template, expires_at, seed_version) VALUES (gen_random_uuid(), 'atlas', true, 'infinity', $1) RETURNING id", [SEED_VERSION])).rows[0]!.id;
    await client.query("INSERT INTO platform.workspace_usage (workspace_id) VALUES ($1)", [ws]);
    await client.query("SELECT set_config('app.workspace_id', $1, true)", [ws]);
    const load = (table: string, columns: string, rows: unknown[]) =>
      client.query(`INSERT INTO atlas.${table} (workspace_id, ${columns}) SELECT $1, ${columns} FROM jsonb_to_recordset($2::jsonb) AS x(${recordType(table)})`, [ws, JSON.stringify(rows)]);
    await load("app_user", "id, name, email, role, team, active", seed.users);
    await load("role_permission", "role, permissions", Object.entries(DEFAULT_ROLE_PERMISSIONS).map(([role, permissions]) => ({ role, permissions })));
    await load("category", "id, name, description, sla_hours, active", seed.categories.map((c) => ({ ...c, sla_hours: c.slaHours })));
    await load(
      "case_file",
      "id, title, category_id, status, priority, created_by, assignee_id, created_at, updated_at, submitted_at, resolved_at, due_at, data, amount, version",
      seed.cases.map((c) => ({ id: c.id, title: c.title, category_id: c.categoryId, status: c.status, priority: c.priority, created_by: c.createdBy, assignee_id: c.assigneeId, created_at: c.createdAt, updated_at: c.updatedAt, submitted_at: c.submittedAt, resolved_at: c.resolvedAt, due_at: c.dueAt, data: c.data, amount: c.amount, version: c.version })),
    );
    await load("case_activity", "case_id, at, actor_id, kind, from_status, to_status, message", seed.activities.map((a) => ({ case_id: a.caseId, at: a.at, actor_id: a.actorId, kind: a.kind, from_status: a.from ?? null, to_status: a.to ?? null, message: a.message ?? null })));
    await client.query("INSERT INTO atlas.counter (workspace_id, name, value) VALUES ($1, 'case', $2)", [ws, seed.cases.length]);
    await client.query("UPDATE platform.workspace SET seeded_at = $2 WHERE id = $1", [ws, now]);
    await client.query("COMMIT");
    log(`plantilla ${SEED_VERSION}: ${seed.cases.length} expedientes, ${seed.activities.length} actividades`);
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  }
}

function recordType(table: string): string {
  switch (table) {
    case "app_user":
      return "id text, name text, email text, role text, team text, active boolean";
    case "role_permission":
      return "role text, permissions text[]";
    case "category":
      return "id text, name text, description text, sla_hours integer, active boolean";
    case "case_file":
      return "id text, title text, category_id text, status text, priority text, created_by text, assignee_id text, created_at timestamptz, updated_at timestamptz, submitted_at timestamptz, resolved_at timestamptz, due_at timestamptz, data jsonb, amount numeric, version integer";
    default:
      return "case_id text, at timestamptz, actor_id text, kind text, from_status text, to_status text, message text";
  }
}

