/* Configuración del servidor. Nunca se registra ni se devuelve al cliente. */

const read = (k: string) => {
  const v = process.env[k];
  return v && v.trim() !== "" ? v.trim() : undefined;
};

export const isVercel = read("VERCEL") === "1";
export const isProduction = read("VERCEL_ENV") === "production" || read("NODE_ENV") === "production";

export const env = {
  /** Conexión del rol de aplicación (sin propiedad de tablas ni BYPASSRLS). */
  get databaseUrl() {
    const v = read("DATABASE_URL");
    if (!v) throw new Error("DATABASE_URL no está definida.");
    return v;
  },
  /** Conexión del propietario del esquema; sólo la usan las migraciones, nunca las funciones. */
  get migrationsUrl() {
    const v = read("DATABASE_URL_MIGRATIONS");
    if (!v) throw new Error("DATABASE_URL_MIGRATIONS no está definida.");
    return v;
  },
  /** Secreto del HMAC con el que se seudonimizan IPs para el rate limiting. */
  get rateLimitSecret() {
    const v = read("RATE_LIMIT_SECRET");
    if (!v && isVercel) throw new Error("RATE_LIMIT_SECRET no está definida.");
    return v ?? "dev-only-rate-limit-secret";
  },
  get cronSecret() {
    return read("CRON_SECRET");
  },
};
