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

/** URLs de desarrollo por microfrontend (puertos fijos, ver scripts `dev` de cada app). */
export const FRAME_DEV_URLS: Record<PortfolioFrameId, string> = {
  react: "https://portafolio-react-kohl.vercel.app/",
  vue: "https://portafolio-vue-two.vercel.app/",
  svelte: "https://portafolio-svelte-rose.vercel.app/",
  angular: "https://portafolio-angular-liart.vercel.app/",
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
