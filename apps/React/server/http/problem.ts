/* Respuestas HTTP: JSON y Problem Details (RFC 9457). */

export class HttpError extends Error {
  readonly status: number;
  readonly title: string;
  readonly detail: string | undefined;
  readonly extra: Record<string, unknown>;
  readonly headers: Record<string, string>;
  constructor(status: number, title: string, detail?: string, extra: Record<string, unknown> = {}, headers: Record<string, string> = {}) {
    super(detail ?? title);
    this.status = status;
    this.title = title;
    this.detail = detail;
    this.extra = extra;
    this.headers = headers;
  }
}

export const badRequest = (detail: string, extra?: Record<string, unknown>) => new HttpError(400, "Petición no válida", detail, extra);
export const unauthorized = () => new HttpError(401, "Sesión requerida", "Entra con una persona de la demostración para continuar.");
export const forbidden = (detail = "Tu rol no permite esta acción.") => new HttpError(403, "Acción no permitida", detail);
export const notFound = (detail = "El recurso no existe en tu espacio.") => new HttpError(404, "No encontrado", detail);
export const conflict = (detail: string) => new HttpError(409, "Conflicto", detail);
export const preconditionFailed = () => new HttpError(412, "Versión desactualizada", "Otra persona modificó el expediente. Recarga para ver la versión actual.");
export const preconditionRequired = () => new HttpError(428, "Falta If-Match", "Las modificaciones exigen la versión que tienes (cabecera If-Match).");
export const unprocessable = (detail: string, errors?: Record<string, string>) => new HttpError(422, "Datos no válidos", detail, errors ? { errors } : {});
export const tooMany = (retryAfter: number) => new HttpError(429, "Demasiadas peticiones", "Espera un momento antes de volver a intentarlo.", {}, { "Retry-After": String(retryAfter) });
export const unavailable = (detail: string) => new HttpError(503, "Capacidad agotada", detail, {}, { "Retry-After": "600" });

const BASE_HEADERS = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

export function json(body: unknown, init: { status?: number; headers?: Record<string, string> } = {}): Response {
  return new Response(JSON.stringify(body), { status: init.status ?? 200, headers: { ...BASE_HEADERS, "Content-Type": "application/json; charset=utf-8", ...init.headers } });
}

export function noContent(headers: Record<string, string> = {}): Response {
  return new Response(null, { status: 204, headers: { ...BASE_HEADERS, ...headers } });
}

export function problem(e: HttpError, instance: string, correlationId: string): Response {
  const body = { type: "about:blank", title: e.title, status: e.status, detail: e.detail, instance, correlationId, ...e.extra };
  return new Response(JSON.stringify(body), { status: e.status, headers: { ...BASE_HEADERS, "Content-Type": "application/problem+json; charset=utf-8", ...e.headers } });
}

/** Lee un cuerpo JSON con límite de tamaño y tipo de contenido. */
export async function readJson(req: Request, maxBytes = 64 * 1024): Promise<unknown> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) throw new HttpError(415, "Tipo de contenido no admitido", "Envía application/json.");
  const text = await req.text();
  if (new TextEncoder().encode(text).length > maxBytes) throw new HttpError(413, "Cuerpo demasiado grande", `Máximo ${maxBytes} bytes.`);
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw badRequest("El cuerpo no es JSON válido.");
  }
}
