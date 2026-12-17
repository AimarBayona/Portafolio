/* Enrutador de /api/atlas/*. Una sola función de Vercel atiende toda la API del producto. */
import { randomUUID } from "node:crypto";
import { MisconfiguredRoleError } from "../db/pool.js";
import { HttpError, json, notFound, problem } from "../http/problem.js";
import { clientIp, sameOrigin } from "../http/security.js";
import { LIMITS, pgCode, rateLimit } from "../platform/index.js";
import * as r from "./routes.js";

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
type Handler = (ctx: r.Ctx) => Promise<Response> | Response;
type Route = { pattern: RegExp; keys: string[]; methods: Partial<Record<Method, Handler>> };

function route(path: string, methods: Partial<Record<Method, Handler>>): Route {
  const keys: string[] = [];
  const pattern = new RegExp(`^${path.replace(/:(\w+)/g, (_, k: string) => (keys.push(k), "([^/]+)"))}/?$`);
  return { pattern, keys, methods };
}

const ROUTES: Route[] = [
  route("/health", { GET: () => json({ ok: true }) }),
  route("/personas", { GET: r.personas }),
  route("/session", { GET: r.getSession, POST: r.startSession, DELETE: r.endSession }),
  route("/meta", { GET: r.getMeta }),
  route("/usage", { GET: r.getUsage }),
  route("/cases", { GET: r.listCases, POST: r.createCase }),
  route("/cases/summary", { GET: r.caseSummary }),
  route("/cases/:id", { GET: r.getCaseDetail, PATCH: r.patchCase }),
  route("/cases/:id/transitions", { POST: r.transitionCase }),
  route("/cases/:id/assignee", { PUT: r.assignCase }),
  route("/cases/:id/comments", { POST: r.commentCase }),
  route("/validate/supplier-tax-id", { GET: r.checkSupplierTaxId }),
  route("/audit", { GET: r.getAudit }),
  route("/workspace/reset", { POST: r.resetWorkspace }),
];

const UNSAFE = new Set(["POST", "PATCH", "PUT", "DELETE"]);

/**
 * Ruta interna. Con la reescritura de vercel.json llega como ?__path=…; en desarrollo y en las
 * pruebas llega como /api/atlas/…. Se aceptan ambas.
 */
export function apiPath(url: URL): string {
  const viaRewrite = url.searchParams.get("__path");
  if (viaRewrite !== null) return `/${viaRewrite.replace(/^\/+/, "")}`;
  return url.pathname.replace(/^\/api\/atlas/, "") || "/";
}

export async function handle(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const path = apiPath(url);
  const given = req.headers.get("x-correlation-id");
  const correlationId = given && /^[\w-]{8,64}$/.test(given) ? given : randomUUID();
  const withId = (res: Response) => {
    res.headers.set("X-Correlation-Id", correlationId);
    return res;
  };
  try {
    const match = ROUTES.map((x) => ({ x, m: x.pattern.exec(path) })).find((y) => y.m);
    if (!match) throw notFound("Ruta inexistente.");
    const allow = [...Object.keys(match.x.methods), ...(match.x.methods.GET ? ["HEAD"] : []), "OPTIONS"].join(", ");
    if (req.method === "OPTIONS") return withId(new Response(null, { status: 204, headers: { Allow: allow } }));
    const method = (req.method === "HEAD" ? "GET" : req.method) as Method;
    const handler = match.x.methods[method];
    if (!handler) throw new HttpError(405, "Método no permitido", `Esta ruta admite ${allow}.`, {}, { Allow: allow });
    if (UNSAFE.has(method) && !sameOrigin(req)) throw new HttpError(403, "Origen no permitido", "La petición no procede de este sitio.");
    if (path !== "/health") await rateLimit(LIMITS.request, clientIp(req));
    const params = Object.fromEntries(match.x.keys.map((k, i) => [k, decodeURIComponent(match.m![i + 1]!)]));
    const res = await handler({ req, url, params, correlationId });
    return withId(req.method === "HEAD" ? new Response(null, { status: res.status, headers: res.headers }) : res);
  } catch (e) {
    return withId(problem(toHttpError(e, correlationId), path, correlationId));
  }
}

function toHttpError(e: unknown, correlationId: string): HttpError {
  if (e instanceof HttpError) return e;
  const code = pgCode(e);
  if (code === "P0003") return new HttpError(507, "Cuota del espacio agotada", "Tu espacio alcanzó su límite de almacenamiento. Restablece los datos o espera a que caduque.");
  if (code === "P0001") return new HttpError(503, "Capacidad agotada", "La demostración alcanzó su capacidad.", {}, { "Retry-After": "600" });
  if (code === "40001" || code === "40P01") return new HttpError(409, "Conflicto de concurrencia", "Vuelve a intentarlo.");
  // Sin datos de la petición ni de la conexión en el registro: sólo el tipo y la correlación.
  console.error(`[atlas] ${correlationId} ${e instanceof MisconfiguredRoleError ? e.message : e instanceof Error ? `${e.name}: ${e.message}` : "error"}`);
  return new HttpError(500, "Error interno", "Algo falló al procesar la petición. Indica este identificador si lo reportas.");
}
