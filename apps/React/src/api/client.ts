/* Cliente HTTP de /api/atlas. La cookie de sesión es HttpOnly: el navegador la gestiona y este
   código nunca la ve. Los errores llegan como Problem Details y se exponen tipados. */
import type { Problem } from "../domain/contracts.js";

export class ApiError extends Error {
  readonly problem: Problem;
  constructor(problem: Problem) {
    super(problem.detail ?? problem.title);
    this.problem = problem;
  }
  get status() {
    return this.problem.status;
  }
}

type Options = { method?: string; body?: unknown; version?: number; signal?: AbortSignal };

export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.version !== undefined) headers["If-Match"] = `"${opts.version}"`;
  let res: Response;
  try {
    res = await fetch(`/api/atlas${path}`, { method: opts.method ?? "GET", headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body), credentials: "same-origin", signal: opts.signal ?? null });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError({ type: "about:blank", title: "Sin conexión", status: 0, detail: "No se pudo contactar con el servicio. Revisa tu conexión e inténtalo de nuevo." });
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const data: unknown = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const p = (data ?? {}) as Partial<Problem>;
    throw new ApiError({ type: p.type ?? "about:blank", title: p.title ?? `Error ${res.status}`, status: res.status, ...(p.detail ? { detail: p.detail } : {}), ...(p.correlationId ? { correlationId: p.correlationId } : {}), ...(p.errors ? { errors: p.errors } : {}) });
  }
  return data as T;
}

export const errorMessage = (e: unknown) => (e instanceof ApiError ? (e.problem.detail ?? e.problem.title) : e instanceof Error ? e.message : "Error inesperado.");
