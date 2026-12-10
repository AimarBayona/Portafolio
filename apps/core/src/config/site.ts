import { resolveFrameUrls, type PortfolioFrameId } from "@portfolio/contracts";

/**
 * Configuración de despliegue. Las variables NEXT_PUBLIC_* se resuelven en build;
 * los valores por defecto corresponden al entorno local de `pnpm dev`.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const FRAME_URLS: Record<PortfolioFrameId, string> = resolveFrameUrls({
  // Acceso literal a cada variable: Next.js sólo inlinea `process.env.NEXT_PUBLIC_X` escrito así.
  react: process.env.NEXT_PUBLIC_FRAME_URL_REACT,
  angular: process.env.NEXT_PUBLIC_FRAME_URL_ANGULAR,
  vue: process.env.NEXT_PUBLIC_FRAME_URL_VUE,
  svelte: process.env.NEXT_PUBLIC_FRAME_URL_SVELTE,
});

/** Intervalo del latido FRAME_PING → FRAME_PONG una vez conectado. */
export const FRAME_HEARTBEAT_MS = 10_000;

/** Tiempo máximo para completar el handshake antes de mostrar el estado de error. */
export const FRAME_HANDSHAKE_TIMEOUT_MS = 12_000;

/** Navegación principal: rutas propias en lugar de anclas de una página interminable. */
export const NAV_ITEMS = [
  { href: "/#experiencia", label: "Experiencia" },
  { href: "/projects", label: "Proyectos" },
  { href: "/engineering", label: "Ingeniería" },
  { href: "/architecture", label: "Arquitectura" },
  { href: "/lab", label: "Laboratorio" },
  { href: "/responsive", label: "Responsive" },
] as const;

/** Sólo en el menú móvil (en escritorio viven como CTA de cabecera, hero y pie). */
export const NAV_SECONDARY = [
  { href: "/#contacto", label: "Contacto" },
  { href: "/cv", label: "CV" },
] as const;
