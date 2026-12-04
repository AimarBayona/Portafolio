/** Identificadores de cada aplicación del ecosistema. `nextjs` es el host (core). */
export type PortfolioFrameId = "react" | "angular" | "vue" | "svelte";
export type PortfolioAppId = PortfolioFrameId | "nextjs";

/** Orden canónico de presentación de los microfrontends. */
export const FRAME_IDS: readonly PortfolioFrameId[] = ["react", "angular", "vue", "svelte"] as const;

export function isPortfolioFrameId(value: unknown): value is PortfolioFrameId {
  return typeof value === "string" && (FRAME_IDS as readonly string[]).includes(value);
}

/** Origen del host (core) en desarrollo. En producción se sobrescribe por entorno. */
export const HOST_DEV_ORIGIN = "http://localhost:3000";

/**
 * URLs de desarrollo por microfrontend (puertos fijos, ver scripts `dev` de cada app).
 * Las URLs de producción NO viven aquí: se inyectan con `NEXT_PUBLIC_FRAME_URL_*` en el core.
 */
export const FRAME_DEV_URLS: Record<PortfolioFrameId, string> = {
  react: "http://localhost:3001",
  vue: "http://localhost:3002",
  svelte: "http://localhost:3003",
  angular: "http://localhost:3004",
};

/**
 * Metadatos de presentación. Los colores NO viven aquí: cada app usa
 * `var(--brand-<id>)` de `@portfolio/design-tokens` para evitar valores duplicados.
 */
export const FRAME_META: Record<PortfolioAppId, { label: string; version: string; tagline: string }> = {
  nextjs: { label: "Next.js", version: "16", tagline: "Plataforma, orquestación y experiencia global" },
  react: { label: "React", version: "19", tagline: "Ingeniería de componentes" },
  angular: { label: "Angular", version: "22", tagline: "Arquitectura empresarial" },
  vue: { label: "Vue", version: "3", tagline: "Ingeniería reactiva y composición" },
  svelte: { label: "Svelte", version: "5", tagline: "Interfaces ligeras y rendimiento" },
};

/** Convierte una URL en su origin; devuelve null si no es válida. */
export function toOrigin(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

/**
 * Convierte una lista separada por comas/espacios (p. ej. `VITE_PORTFOLIO_HOST_ORIGIN`)
 * en orígenes normalizados y únicos. Entradas inválidas se descartan.
 */
export function parseOriginList(value: string | readonly string[] | null | undefined): string[] {
  const raw = typeof value === "string" ? value.split(/[\s,]+/) : [...(value ?? [])];
  const origins = raw.map((v) => v.trim()).filter(Boolean).map(toOrigin);
  return [...new Set(origins.filter((o): o is string => o !== null && o !== "null"))];
}

/**
 * Determina el origen real del documento que incrusta al frame, SIN confiar en él todavía:
 * `location.ancestorOrigins` (Chromium/Safari) o, en su defecto, `document.referrer`.
 */
export function detectParentOrigin(win: Window): string | null {
  const ancestors = (win.location as (Location & { ancestorOrigins?: DOMStringList }) | undefined)?.ancestorOrigins;
  if (ancestors && ancestors.length > 0) return toOrigin(ancestors[0] ?? "");
  const referrer = win.document?.referrer;
  return referrer ? toOrigin(referrer) : null;
}

/**
 * Elige el origen del host con el que hablar: el origen real del padre si está en la lista
 * autorizada; si no puede detectarse y sólo hay uno autorizado, ese. Nunca devuelve `*`.
 */
export function resolveHostOrigin(allowed: readonly string[], detected: string | null): string | null {
  if (detected) return allowed.includes(detected) ? detected : null;
  return allowed.length === 1 ? (allowed[0] ?? null) : null;
}

/**
 * URLs de los frames para el host: valores de entorno (recortados; vacío = no definido)
 * con respaldo en `FRAME_DEV_URLS`. Una URL inválida falla en build, no en el navegador.
 */
export function resolveFrameUrls(
  env: Partial<Record<PortfolioFrameId, string | undefined>>,
): Record<PortfolioFrameId, string> {
  return Object.fromEntries(
    FRAME_IDS.map((id) => {
      const value = env[id]?.trim() || FRAME_DEV_URLS[id];
      if (!toOrigin(value)) throw new Error(`URL inválida para el microfrontend "${id}": ${value}`);
      return [id, value];
    }),
  ) as Record<PortfolioFrameId, string>;
}
