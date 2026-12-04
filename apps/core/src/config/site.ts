import { FRAME_DEV_URLS, type PortfolioFrameId } from "@portfolio/contracts";

/**
 * Configuración de despliegue. Las variables NEXT_PUBLIC_* se resuelven en build;
 * los valores por defecto corresponden al entorno local de `pnpm dev`.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const FRAME_URLS: Record<PortfolioFrameId, string> = {
  react: process.env.NEXT_PUBLIC_FRAME_URL_REACT ?? FRAME_DEV_URLS.react,
  angular: process.env.NEXT_PUBLIC_FRAME_URL_ANGULAR ?? FRAME_DEV_URLS.angular,
  vue: process.env.NEXT_PUBLIC_FRAME_URL_VUE ?? FRAME_DEV_URLS.vue,
  svelte: process.env.NEXT_PUBLIC_FRAME_URL_SVELTE ?? FRAME_DEV_URLS.svelte,
};

/** Tiempo máximo para completar el handshake antes de mostrar el estado de error. */
export const FRAME_HANDSHAKE_TIMEOUT_MS = 12_000;

export const NAV_ITEMS = [
  { href: "/#perfil", label: "Perfil" },
  { href: "/#experiencia", label: "Experiencia" },
  { href: "/#proyectos", label: "Proyectos" },
  { href: "/architecture", label: "Arquitectura" },
  { href: "/lab", label: "Laboratorio" },
  { href: "/#contacto", label: "Contacto" },
] as const;
