import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env, isProduction, isVercel } from "../env.js";

export const SESSION_COOKIE = "atlas_session";

/** Token opaco de 256 bits. Sólo viaja en la cookie; en la base se guarda su SHA-256. */
export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest();

/** HMAC con secreto de entorno: identifica IPs para el rate limiting sin que se puedan revertir. */
export const pseudonym = (value: string) => createHmac("sha256", env.rateLimitSecret).update(value).digest();

export function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=") || undefined;
  }
  return undefined;
}

export function sessionCookie(token: string, expires: Date): string {
  // Secure también en local: los navegadores lo aceptan en http://localhost.
  return `${SESSION_COOKIE}=${token}; Path=/api; HttpOnly; Secure; SameSite=Lax; Expires=${expires.toUTCString()}`;
}
export const clearSessionCookie = () => `${SESSION_COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

/**
 * IP del cliente. En Vercel la plataforma fija x-real-ip / x-forwarded-for con la IP que ve
 * su borde, así que el cliente no puede falsificarlas. Fuera de Vercel no hay un proxy de
 * confianza: no se leen cabeceras y todo cuenta como un único origen.
 */
export function clientIp(req: Request): string {
  if (!isVercel) return "local";
  return req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/** CSRF, complemento de SameSite=Lax: en métodos con efectos, si llega Origin debe ser el propio sitio. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function validCronAuth(req: Request): boolean {
  const secret = env.cronSecret;
  if (!secret) return !isProduction && !isVercel;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return given.length === want.length && timingSafeEqual(given, want);
}
