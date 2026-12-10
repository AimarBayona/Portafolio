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

/** CV original en PDF (copia de CV_Aimar_Bayona.pdf de la raíz). Publicado por decisión del propietario, referencias incluidas. */
export const CV_PDF = { href: "/documents/CV_Aimar_Bayona.pdf", fileName: "CV_Aimar_Bayona.pdf", size: "123 kB" } as const;

/** Intervalo del latido FRAME_PING → FRAME_PONG una vez conectado. */
export const FRAME_HEARTBEAT_MS = 10_000;

/** Tiempo máximo para completar el handshake antes de mostrar el estado de error. */
export const FRAME_HANDSHAKE_TIMEOUT_MS = 12_000;

export type NavItem = { href: string; label: string; /** Rutas hijas que también lo marcan como activo. */ also?: readonly string[] };

/**
 * Navegación principal: cinco destinos, en el orden en que un evaluador los busca
 * (evidencia → trayectoria → profundidad → demostración → contacto). Las anclas de la
 * portada (`/#…`) se marcan activas por scrollspy.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/projects", label: "Proyectos" },
  { href: "/#experiencia", label: "Experiencia" },
  { href: "/engineering", label: "Ingeniería", also: ["/architecture"] },
  { href: "/lab", label: "Laboratorio" },
  // Destino principal: es una de las demostraciones de criterio frontend más directas.
  { href: "/responsive", label: "Responsive" },
  { href: "/#contacto", label: "Contacto" },
];

/** Destinos de segundo nivel: menú móvil y pie (en escritorio, CV es el CTA de cabecera). */
export const NAV_SECONDARY: readonly NavItem[] = [
  { href: "/architecture", label: "Arquitectura y ADRs" },
  { href: "/cv", label: "CV" },
];
