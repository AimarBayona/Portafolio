/* Utilidades de prueba: base de datos desechable y un cliente HTTP con cookies que llama al mismo
   manejador fetch que despliega Vercel. */
import pg from "pg";
import { closePool } from "../db/pool.js";

/** URL del propietario de la base de pruebas (se recrea). Sin ella, las pruebas de API se omiten. */
export const OWNER_URL = process.env["ATLAS_TEST_OWNER_URL"];
/** URL del rol de aplicación sobre la misma base. */
export const APP_URL = process.env["ATLAS_TEST_APP_URL"];
export const hasDb = Boolean(OWNER_URL && APP_URL);

export async function resetDatabase(): Promise<void> {
  const target = new URL(OWNER_URL!);
  const dbName = target.pathname.slice(1);
  if (!/_test$/.test(dbName)) throw new Error("Por seguridad, la base de pruebas debe terminar en _test.");
  const admin = new URL(OWNER_URL!);
  admin.pathname = "/postgres";
  const c = new pg.Client({ connectionString: admin.toString() });
  await c.connect();
  await c.query(`DROP DATABASE IF EXISTS ${pg.escapeIdentifier(dbName)} WITH (FORCE)`);
  await c.query(`CREATE DATABASE ${pg.escapeIdentifier(dbName)}`);
  await c.end();
  process.env["DATABASE_URL_MIGRATIONS"] = OWNER_URL;
  process.env["DATABASE_URL"] = APP_URL;
  const { migrate } = await import("../db/migrate.js");
  await migrate(() => undefined);
}

export async function owner<T>(fn: (c: pg.Client) => Promise<T>): Promise<T> {
  const c = new pg.Client({ connectionString: OWNER_URL });
  await c.connect();
  try {
    return await fn(c);
  } finally {
    await c.end();
  }
}

export async function app<T>(fn: (c: pg.Client) => Promise<T>): Promise<T> {
  const c = new pg.Client({ connectionString: APP_URL });
  await c.connect();
  try {
    return await fn(c);
  } finally {
    await c.end();
  }
}

export const clearRateLimits = () => owner((c) => c.query("DELETE FROM platform.rate_limit"));
export { closePool };

// Las pruebas inspeccionan cuerpos JSON arbitrarios: aquí `any` evita un cast en cada aserción.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Res = { status: number; headers: Headers; body: any };

/** Cliente con su propio tarro de cookies: cada instancia es un visitante distinto. */
export class Visitor {
  cookie = "";
  async call(method: string, path: string, opts: { body?: unknown; headers?: Record<string, string>; raw?: string } = {}): Promise<Res> {
    const { handle } = await import("../atlas/router.js");
    const headers: Record<string, string> = { host: "atlas.test", ...opts.headers };
    if (this.cookie) headers["cookie"] = this.cookie;
    if (opts.body !== undefined) headers["content-type"] ??= "application/json";
    const res = await handle(new Request(`https://atlas.test/api/atlas${path}`, { method, headers, body: opts.raw ?? (opts.body === undefined ? undefined : JSON.stringify(opts.body)) }));
    for (const sc of res.headers.getSetCookie()) {
      const [pair] = sc.split(";");
      this.cookie = /=$/.test(pair!) || /Max-Age=0/.test(sc) ? "" : pair!;
    }
    const text = method === "HEAD" ? "" : await res.text();
    return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null };
  }
  get = (p: string, h?: Record<string, string>) => this.call("GET", p, { headers: h });
  post = (p: string, body?: unknown, h?: Record<string, string>) => this.call("POST", p, { body: body ?? {}, headers: h });
  patch = (p: string, body: unknown, h?: Record<string, string>) => this.call("PATCH", p, { body, headers: h });
  put = (p: string, body: unknown, h?: Record<string, string>) => this.call("PUT", p, { body, headers: h });
  async login(userId: string, newWorkspace = false) {
    const r = await this.post("/session", newWorkspace ? { userId, newWorkspace } : { userId });
    if (r.status !== 201) throw new Error(`login ${userId}: ${r.status} ${JSON.stringify(r.body)}`);
    return r;
  }
}

/** Datos completos y válidos de un reembolso (categoría con importe por campo). */
export const reembolso = (importe: number) => ({ fechaGasto: "2026-12-01", tipo: "Formación", importe, detalle: "Curso de actualización profesional." });
/** Compra con líneas: el importe (cantidad x precio) puede superar el límite del operador. */
export const compra = (cantidad: number, precio: number) => ({ centroCosto: "Tecnología", urgente: false, justificacion: "Renovación de equipos del área de soporte para el próximo trimestre.", items: [{ descripcion: "Portátiles", cantidad, precio }] });
